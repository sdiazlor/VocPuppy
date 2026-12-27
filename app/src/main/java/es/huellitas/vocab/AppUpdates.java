package es.huellitas.vocab;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import org.json.*;
import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Locale;

final class AppUpdates {
    private static final String LATEST = "https://api.github.com/repos/sdiazlor/VocPuppy/releases/latest";
    private static final int NOTICE = 42;
    private final MainActivity host;
    private final NotificationManager notices;
    boolean automatic = true;
    private boolean checking, installing, foreground, needsPermission, readyToInstall;
    private long checkedAt;
    private ReleaseAsset offer;

    AppUpdates(MainActivity activity) {
        host = activity;
        notices = host.getSystemService(NotificationManager.class);
    }

    void resume() {
        foreground = true;
        if (needsPermission) {
            needsPermission = false;
            if (host.getPackageManager().canRequestPackageInstalls()) install();
            else send("permission");
        } else if (readyToInstall) {
            launchInstaller();
        } else if (host.pageReady) {
            if (automatic && offer!=null) notifyUser();
            check(false);
        }
    }

    void pause() { foreground = false; }

    private void send(String status) {
        if (host.isDestroyed()) return;
        String version = offer == null ? "" : offer.version;
        host.web.evaluateJavascript("updates.receive(" + JSONObject.quote(status) + "," +
            JSONObject.quote(version) + ")", null);
    }

    void check(boolean manual) {
        if (!manual && !automatic) return;
        if (checking || installing || needsPermission || readyToInstall) return;
        long now = SystemClock.elapsedRealtime();
        if (!manual && checkedAt!=0 && now-checkedAt<60000) return;
        checkedAt = now;
        checking = true;
        send("checking");
        new Thread(new Runnable() { @Override public void run() {
            try {
                String installed = host.getPackageManager().getPackageInfo(host.getPackageName(),0).versionName;
                ReleaseAsset found = latest(installed);
                host.runOnUiThread(new Runnable() { @Override public void run() {
                    checking = false;
                    if (host.isDestroyed()) return;
                    offer = found;
                    send(offer==null ? "current" : "available");
                    if (offer==null) notices.cancel(NOTICE);
                    else if (automatic) notifyUser();
                }});
            } catch (Exception e) {
                host.runOnUiThread(new Runnable() { @Override public void run() { checking = false; send("offline"); }});
            }
        }}, "Version check").start();
    }

    private void notifyUser() {
        if (!foreground || offer==null) return;
        SharedPreferences prefs = host.getSharedPreferences("updates",Context.MODE_PRIVATE);
        if (offer.version.equals(prefs.getString("notified",""))) return;
        if (Build.VERSION.SDK_INT>=33 && host.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)
                != PackageManager.PERMISSION_GRANTED) {
            if (!prefs.getBoolean("asked",false)) {
                prefs.edit().putBoolean("asked",true).apply();
                host.requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},NOTICE);
            }
            return;
        }
        if (!notices.areNotificationsEnabled()) return;
        notices.createNotificationChannel(new NotificationChannel("updates","App updates",NotificationManager.IMPORTANCE_DEFAULT));
        PendingIntent open = PendingIntent.getActivity(host,NOTICE,
            new Intent(host,MainActivity.class).setAction("es.huellitas.vocab.SHOW_UPDATE"),
            PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
        Notification notification = new Notification.Builder(host,"updates")
            .setSmallIcon(android.R.drawable.stat_sys_download_done).setColor(0xff5aa9e6)
            .setContentTitle("VocPuppy update available")
            .setContentText("Version " + offer.version + " is ready. Tap to open VocPuppy.")
            .setAutoCancel(true).setContentIntent(open).build();
        notices.notify(NOTICE,notification);
        prefs.edit().putString("notified",offer.version).apply();
    }

    void permissionResult(int requestCode) {
        if (requestCode==NOTICE) notifyUser();
    }

    private static HttpURLConnection connect(String address) throws IOException {
        URL url = new URL(address);
        for (int n=0; n<5 && ReleaseAsset.allowed(url); n++) {
            HttpURLConnection c = (HttpURLConnection)url.openConnection();
            c.setInstanceFollowRedirects(false);
            c.setUseCaches(false);
            c.setConnectTimeout(12000);
            c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent","VocPuppy-Android");
            c.setRequestProperty("Accept-Encoding","identity");
            try {
                int status = c.getResponseCode();
                if (status==200) return c;
                String next = c.getHeaderField("Location");
                if (status<300 || status>=400 || next==null) throw new IOException();
                url = new URL(url,next);
            } catch (IOException e) { c.disconnect(); throw e; }
            c.disconnect();
        }
        throw new IOException();
    }

    private static void transfer(String url, OutputStream out, int limit, MessageDigest hash) throws IOException {
        HttpURLConnection c = connect(url);
        try (InputStream input = c.getInputStream()) {
            byte[] buffer = new byte[32768];
            int total = 0, n;
            while ((n=input.read(buffer))!=-1) {
                total += n;
                if (total>limit) throw new IOException();
                out.write(buffer,0,n);
                if (hash!=null) hash.update(buffer,0,n);
            }
            if (hash!=null && total!=limit) throw new IOException();
        } finally { c.disconnect(); }
    }

    static ReleaseAsset latest(String installed) throws Exception {
        ByteArrayOutputStream body = new ByteArrayOutputStream();
        transfer(LATEST,body,1024*1024,null);
        JSONObject release = new JSONObject(body.toString("UTF-8"));
        if (release.getBoolean("draft") || release.getBoolean("prerelease")) return null;
        String tag = release.getString("tag_name");
        if (!tag.startsWith("v") || !ReleaseAsset.valid(tag.substring(1))) throw new IOException();
        String version = tag.substring(1);
        if (!ReleaseAsset.newer(version,installed)) return null;
        JSONArray assets = release.getJSONArray("assets");
        for (int i=0;i<assets.length();i++) {
            JSONObject asset = assets.getJSONObject(i);
            if (("VocPuppy-"+version+".apk").equals(asset.getString("name"))
                    && "uploaded".equals(asset.getString("state")))
                return new ReleaseAsset(version,asset.getString("browser_download_url"),
                    asset.getString("digest"),asset.getInt("size"));
        }
        throw new IOException();
    }

    // Only the explicit Update button can start this flow. The WebView never supplies a URL.
    void install() {
        if (!foreground || offer==null || checking || installing || needsPermission) return;
        if (!host.getPackageManager().canRequestPackageInstalls()) {
            try {
                needsPermission = true;
                send("permission");
                host.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:"+host.getPackageName())));
            } catch (RuntimeException e) { needsPermission = false; send("permission"); }
            return;
        }
        installing = true;
        ReleaseAsset chosen = offer;
        send("downloading");
        new Thread(new Runnable() { @Override public void run() {
            try {
                download(chosen);
                host.runOnUiThread(new Runnable() { @Override public void run() {
                    if (host.isDestroyed()) return;
                    readyToInstall = true;
                    if (foreground) launchInstaller();
                }});
            } catch (Exception e) {
                host.runOnUiThread(new Runnable() { @Override public void run() { installing = false; send("failed"); }});
            }
        }}, "VocPuppy download").start();
    }

    private void download(ReleaseAsset asset) throws Exception {
        File tmp = File.createTempFile("pending-", ".apk",host.getCacheDir());
        try {
            MessageDigest hash = MessageDigest.getInstance("SHA-256");
            try (FileOutputStream stream = new FileOutputStream(tmp)) {
                transfer(asset.url,stream,asset.size,hash);
            }
            StringBuilder actual = new StringBuilder();
            for (byte b : hash.digest()) actual.append(String.format(Locale.ROOT,"%02x",b & 255));
            if (!asset.digest.equals(actual.toString())) throw new IOException();

            PackageManager pm = host.getPackageManager();
            PackageInfo app = pm.getPackageInfo(host.getPackageName(),PackageManager.GET_SIGNATURES);
            PackageInfo apk = pm.getPackageArchiveInfo(tmp.getAbsolutePath(),PackageManager.GET_SIGNATURES);
            if (apk==null || !app.packageName.equals(apk.packageName) ||
                !asset.version.equals(apk.versionName) || apk.versionCode<=app.versionCode ||
                app.signatures==null || app.signatures.length==0 ||
                !Arrays.equals(app.signatures,apk.signatures)) throw new IOException();
            if (!tmp.renameTo(new File(host.getCacheDir(),UpdateProvider.FILE))) throw new IOException();
        } finally { if (tmp.exists()) tmp.delete(); }
    }

    private void launchInstaller() {
        readyToInstall = installing = false;
        try {
            Intent intent = new Intent(Intent.ACTION_VIEW)
                .setDataAndType(UpdateProvider.uri(host), UpdateProvider.APK)
                .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            host.startActivity(intent);
            send("available");
        } catch (RuntimeException e) { send("failed"); }
    }
}
