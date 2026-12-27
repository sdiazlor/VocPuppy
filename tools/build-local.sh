#!/bin/bash
# Offline build for the current Java-only project, using the Android SDK directly.
set -euo pipefail
cd "$(dirname "$0")/.."
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Library/Android/sdk}}"
if [[ -f local.properties ]]; then
    configured="$(sed -n 's/^sdk.dir=//p' local.properties | head -1)"
    sdk="${configured:-$sdk}"
fi
export ANDROID_HOME="$sdk"
if [[ -x '/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/javac' ]]; then
    export JAVA_HOME='/Applications/Android Studio.app/Contents/jbr/Contents/Home'
    export PATH="$JAVA_HOME/bin:$PATH"
fi
bt="$sdk/build-tools/36.0.0"
platform="$sdk/platforms/android-37.0/android.jar"
[[ -f "$platform" ]] || platform="$sdk/platforms/android-37/android.jar"
if [[ ! -x "$bt/aapt2" || ! -f "$platform" ]]; then
    echo "Missing Android SDK Platform 37 or Build Tools 36.0.0 in $sdk" >&2
    exit 1
fi
version=$(awk -F'"' '/versionName =/{print $2}' app/build.gradle)
code=$(awk '/versionCode =/{print $3}' app/build.gradle)
grep -Fq "const APP_RELEASE='$version'" app/src/main/assets/storage.js || { echo "Update APP_RELEASE to $version before building." >&2; exit 1; }
mkdir -p build dist .local
out="$(mktemp -d "$PWD/build/android.XXXXXXXX")"
trap 'rm -rf "$out"' EXIT
src=app/src/main
mkdir "$out/classes" "$out/dex"
sed 's/<manifest /<manifest package="es.huellitas.vocab" /;s/\${applicationId}/es.huellitas.vocab/g' "$src/AndroidManifest.xml" > "$out/AndroidManifest.xml"
"$bt/aapt2" compile --dir "$src/res" -o "$out/resources.zip"
"$bt/aapt2" link -I "$platform" --manifest "$out/AndroidManifest.xml" -A "$src/assets" \
    --min-sdk-version 26 --target-sdk-version 37 --version-code "$code" --version-name "$version" \
    -o "$out/resources.apk" "$out/resources.zip"
javac -encoding UTF-8 --release 8 -classpath "$platform" \
    -d "$out/classes" "$src"/java/es/huellitas/vocab/*.java
jar cf "$out/app.jar" -C "$out/classes" .
"$bt/d8" --release --min-api 26 --lib "$platform" --output "$out/dex" "$out/app.jar"
zip -qj "$out/resources.apk" "$out/dex/classes.dex"
"$bt/zipalign" -f 4 "$out/resources.apk" "$out/aligned.apk"
key="${VOCPUPPY_KEYSTORE:-.local/vocpuppy-release.p12}"
password="${VOCPUPPY_PASSWORD_FILE:-$HOME/Library/Application Support/VocPuppy/signing-password}"
if [[ ! -r "$key" || ! -r "$password" ]]; then
    echo "Missing release signing files. For development use ./gradlew assembleDebug." >&2
    exit 1
fi
"$bt/apksigner" sign --ks "$key" --ks-key-alias vocpuppy --ks-pass "file:$password" \
    --v4-signing-enabled false --out "$out/signed.apk" "$out/aligned.apk"
"$bt/apksigner" verify --verbose "$out/signed.apk"
"$bt/zipalign" -c 4 "$out/signed.apk"
# Pin the installed certificate, independent of any previous local build.
signer=$("$bt/apksigner" verify --print-certs "$out/signed.apk" | awk '/certificate SHA-256 digest:/ {print $NF}')
metadata=$("$bt/aapt" dump badging "$out/signed.apk")
if [[ "$signer" != a3555a74eb6052202ba0d5229a9257e77e9ec7d3008417f51b5bd35639196509 ]] ||
    grep -q 'application-debuggable' <<< "$metadata" ||
    ! grep -Fq "package: name='es.huellitas.vocab' versionCode='$code' versionName='$version'" <<< "$metadata"; then
    echo "Refusing release with unexpected certificate, debugging or package metadata." >&2
    exit 1
fi
python3 tools/preview.py
cp dist/VocPuppy.html "dist/VocPuppy-$version.html"
mv "$out/signed.apk" "dist/VocPuppy-$version.apk"
echo "Verified release at $PWD/dist/VocPuppy-$version.apk"
