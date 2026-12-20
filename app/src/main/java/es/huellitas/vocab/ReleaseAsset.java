package es.huellitas.vocab;

import java.net.URL;
import java.util.Arrays;

final class ReleaseAsset {
    static final String REPO = "https://github.com/sdiazlor/VocPuppy";
    final String version, url, digest;
    final int size;

    ReleaseAsset(String version, String url, String digest, int size) {
        String expected = REPO + "/releases/download/v" + version + "/VocPuppy-" + version + ".apk";
        if (!valid(version) || !expected.equals(url) || !digest.matches("sha256:[a-f0-9]{64}") ||
                size <= 0 || size > 100 * 1024 * 1024) throw new IllegalArgumentException();
        this.version = version;
        this.url = url;
        this.digest = digest.substring(7);
        this.size = size;
    }

    static boolean valid(String v) { return v.matches("[0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6}"); }

    static boolean newer(String candidate, String installed) {
        if (!valid(candidate) || !valid(installed)) return false;
        String[] a = candidate.split("\\."), b = installed.split("\\.");
        for (int i=0; i<3; i++) {
            int diff = Integer.parseInt(a[i]) - Integer.parseInt(b[i]);
            if (diff != 0) return diff > 0;
        }
        return false;
    }

    static boolean allowed(URL url) {
        return "https".equals(url.getProtocol()) && url.getUserInfo()==null &&
            (url.getPort()==-1 || url.getPort()==443) &&
            Arrays.asList("api.github.com", "github.com", "release-assets.githubusercontent.com",
                "objects.githubusercontent.com").contains(url.getHost());
    }
}
