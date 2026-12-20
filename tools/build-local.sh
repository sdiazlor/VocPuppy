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
sed 's/<manifest /<manifest package="es.huellitas.vocab" /' "$src/AndroidManifest.xml" > "$out/AndroidManifest.xml"
"$bt/aapt2" compile --dir "$src/res" -o "$out/resources.zip"
"$bt/aapt2" link -I "$platform" --manifest "$out/AndroidManifest.xml" -A "$src/assets" \
    --min-sdk-version 26 --target-sdk-version 34 --version-code "$code" --version-name "$version" --debug-mode \
    -o "$out/resources.apk" "$out/resources.zip"
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$platform" \
    -d "$out/classes" "$src"/java/es/huellitas/vocab/*.java
jar cf "$out/app.jar" -C "$out/classes" .
"$bt/d8" --debug --min-api 26 --lib "$platform" --output "$out/dex" "$out/app.jar"
zip -qj "$out/resources.apk" "$out/dex/classes.dex"
"$bt/zipalign" -f 4 "$out/resources.apk" "$out/aligned.apk"
key=.local/huellitas-debug.keystore
if [[ ! -f "$key" ]]; then
    if [[ -f dist/VocPuppy-debug.apk || -f dist/VocPuppy-0.7.apk ]]; then
        echo "Restore the original signing key before building an update." >&2
        exit 1
    fi
    (umask 077; keytool -genkeypair -keystore "$key" -storepass android -keypass android \
      -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=VocPuppy Debug,O=Local,C=ES")
fi
"$bt/apksigner" sign --ks "$key" --ks-pass pass:android --key-pass pass:android \
    --v4-signing-enabled false --out "$out/signed.apk" "$out/aligned.apk"
"$bt/apksigner" verify --verbose "$out/signed.apk"
"$bt/zipalign" -c 4 "$out/signed.apk"
signer() {
    "$bt/apksigner" verify --print-certs "$1" | grep 'certificate SHA-256 digest:'
}
if [[ -f dist/VocPuppy-debug.apk ]] && [[ "$(signer dist/VocPuppy-debug.apk)" != "$(signer "$out/signed.apk")" ]]; then
    echo "The signing certificate changed. Restore the original keystore." >&2
    exit 1
fi
mv "$out/signed.apk" dist/VocPuppy-debug.apk
echo "Verified APK at $PWD/dist/VocPuppy-debug.apk"
