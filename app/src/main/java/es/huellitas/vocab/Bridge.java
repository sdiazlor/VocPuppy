package es.huellitas.vocab;

import android.net.Uri;
import android.webkit.*;
import android.content.Intent;

public class Bridge extends WebChromeClient {
    MainActivity host;
    Bridge(MainActivity a) { host = a; }
    public boolean onJsPrompt(WebView view,String url,String cmd,String value,JsPromptResult result) {
        if (!"file:///android_asset/index.html?android".equals(url)) return false;
        try {
            if ("buildVersion".equals(cmd)) {
                android.content.pm.PackageInfo info = host.getPackageManager().getPackageInfo(host.getPackageName(), 0);
                result.confirm(info.versionName + "-" + info.versionCode);
                return true;
            }
            if ("hasWidget".equals(cmd)) {
                result.confirm(String.valueOf(WordWidget.active(host)));
                return true;
            }
            if ("reminderStatus".equals(cmd)) {
                result.confirm(Reminder.status(host));
                return true;
            }
            if ("clipboard".equals(cmd)) {
                result.confirm(host.clipboardText());
                return true;
            }
            if ("feedback".equals(cmd)) {
                try {
                    host.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(ReleaseAsset.REPO + "/issues/new")));
                    result.confirm("opened");
                } catch (android.content.ActivityNotFoundException | SecurityException e) {
                    result.cancel();
                }
                return true;
            }
            if ("assistantKey".equals(cmd)) {
                String reply = AssistantKeys.handle(host, value);
                if (reply == null) result.cancel();
                else result.confirm(reply);
                return true;
            }
            host.command(cmd,value);
        }
        catch (Exception e) {
            if ("copy".equals(cmd) || "assistantKey".equals(cmd)) {
                result.cancel();
                return true;
            }
            host.message("Could not complete the action");
        }
        result.confirm("");
        return true;
    }
    public boolean onShowFileChooser(WebView view,ValueCallback<Uri[]> callback,FileChooserParams params) {
        if (host.pending!=null) host.pending.onReceiveValue(null);
        host.pending=callback;
        Intent i = new Intent("android.intent.action.GET_CONTENT");
        i.addCategory("android.intent.category.OPENABLE");
        i.setType("*/*");
        if (params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE)
            i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
        if (params.getAcceptTypes().length>0 && params.getAcceptTypes()[0].startsWith("image"))
            i.setType("image/*");
        else if (String.join(",",params.getAcceptTypes()).contains("epub"))
            i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"text/plain","application/epub+zip","application/pdf","application/octet-stream"});
        else if (java.util.Arrays.asList(params.getAcceptTypes()).contains("application/pdf"))
            i.setType("application/pdf");
        else if (String.join(",",params.getAcceptTypes()).contains("csv"))
            i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"text/csv","text/plain","application/csv","application/vnd.ms-excel","text/comma-separated-values","application/octet-stream"});
        try { host.startActivityForResult(i,1); }
        catch(Exception e) { host.pending=null;callback.onReceiveValue(null); }
        return true;
    }
}
