package es.huellitas.vocab;

import java.net.URL;

public final class ReleaseAssetTest {
    private static final String VERSION = "0.10.0";
    private static final String URL_APK = "https://github.com/sdiazlor/VocPuppy/releases/download/v0.10.0/VocPuppy-0.10.0.apk";
    private static final String HASH = "sha256:" + new String(new char[64]).replace('\0','a');

    private static void reject(String url, String hash, int bytes) {
        try {
            new ReleaseAsset(VERSION, url, hash, bytes);
            throw new AssertionError("Unexpectedly accepted asset");
        } catch (IllegalArgumentException expected) {}
    }

    public static void main(String[] args) throws Exception {
        assert ReleaseAsset.newer(VERSION, "0.9.9");
        assert ReleaseAsset.newer("1.0.0", VERSION);
        assert !ReleaseAsset.newer(VERSION, VERSION);
        assert !ReleaseAsset.newer("0.9.0", VERSION);
        assert !ReleaseAsset.newer("1.0.0-rc1", VERSION);
        assert !ReleaseAsset.newer("10000000000.0.0", VERSION);
        ReleaseAsset asset = new ReleaseAsset(VERSION, URL_APK, HASH, 2048);
        assert asset.digest.equals(HASH.substring(7));
        reject(URL_APK.replace("sdiazlor", "other"), HASH, 2048);
        reject(URL_APK.replace("v0.10.0", "v0.9.0"), HASH, 2048);
        reject(URL_APK, "sha256:abc", 2048);
        reject(URL_APK, HASH, 0);
        reject(URL_APK, HASH, Integer.MAX_VALUE);
        assert ReleaseAsset.allowed(new URL(URL_APK));
        assert ReleaseAsset.allowed(new URL("https://release-assets.githubusercontent.com/download"));
        for (String bad : new String[]{"http://github.com", "https://github.com.example.com",
                "https://github.com:1234", "https://example.com@github.com"}) {
            assert !ReleaseAsset.allowed(new URL(bad));
        }
        System.out.println("Release version, asset and redirect checks passed");
    }
}
