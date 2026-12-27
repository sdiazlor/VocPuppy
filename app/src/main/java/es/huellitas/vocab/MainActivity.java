package es.huellitas.vocab;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.webkit.*;
import android.widget.Toast;
import java.io.OutputStream;
import java.io.ByteArrayOutputStream;
import android.graphics.Bitmap;
import android.util.Base64;
import java.util.Locale;

public class MainActivity extends Activity implements TextToSpeech.OnInitListener {
    WebView web;
    AppUpdates updates;
    TextToSpeech voice;
    ValueCallback<Uri[]> pending;
    String title;
    StringBuilder data;

    boolean ready;
    boolean pageReady;
    String incoming;
    private volatile String assistantEndpoint = "";

    public void onCreate(Bundle bundle) {
        super.onCreate(bundle);
        updates = new AppUpdates(this);
        web = new WebView(this);
        applyTheme(false);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri=request.getUrl();
                if (!"https".equals(uri.getScheme()) && !"http".equals(uri.getScheme())) return null;
                String method=request.getMethod();
                if ("https".equals(uri.getScheme())) {
                    if ("freedictionaryapi.com".equals(uri.getAuthority()) &&
                        uri.getEncodedPath().startsWith("/api/v1/entries/") && "GET".equals(method)) return null;
                    if (uri.toString().equals(assistantEndpoint) &&
                        ("POST".equals(method) || "OPTIONS".equals(method))) return null;
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",null,null);
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request) {
                // App content stays on its original local storage origin.
                return true;
            }
        });
        web.setWebChromeClient(new Bridge(this));
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, () -> web.evaluateJavascript("goBack()",null));
        android.widget.FrameLayout frame=new android.widget.FrameLayout(this);
        frame.addView(web);
        if (Build.VERSION.SDK_INT >= 35) {
            frame.setOnApplyWindowInsetsListener((view,insets) -> {
                android.graphics.Insets safe = insets.getInsets(android.view.WindowInsets.Type.systemBars()
                    | android.view.WindowInsets.Type.displayCutout() | android.view.WindowInsets.Type.ime());
                view.setPadding(safe.left,safe.top,safe.right,safe.bottom);
                return android.view.WindowInsets.CONSUMED;
            });
        }
        setContentView(frame);
        voice = new TextToSpeech(this,this);
        if (bundle == null) receiveText(getIntent());
        web.loadUrl("file:///android_asset/index.html?android");
    }
    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (pageReady && "es.huellitas.vocab.SHOW_UPDATE".equals(intent.getAction())) {
            web.evaluateJavascript("updates.focus()",null);
        }
        receiveText(intent);
    }
    private void receiveText(Intent intent) {
        String action = intent.getAction();
        if (!Intent.ACTION_SEND.equals(action) && !Intent.ACTION_PROCESS_TEXT.equals(action)) return;
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        CharSequence text = intent.getCharSequenceExtra(Intent.ACTION_SEND.equals(action)
            ? Intent.EXTRA_TEXT : Intent.EXTRA_PROCESS_TEXT);
        if (text == null && Intent.ACTION_SEND.equals(action)) {
            String html = intent.getStringExtra(Intent.EXTRA_HTML_TEXT);
            if (html != null) text = android.text.Html.fromHtml(html, android.text.Html.FROM_HTML_MODE_COMPACT);
            ClipData clip = intent.getClipData();
            if (text == null && clip != null && clip.getItemCount() > 0) {
                text = clip.getItemAt(0).getText();
            }
        }
        if (text == null || text.length() == 0) {
            message("Select text in your reader or open a TXT file in VocPuppy");
            return;
        }
        incoming = text.toString();
        deliverText();
    }
    private void deliverText() {
        if (pageReady && incoming != null) {
            String script = "receiveText(" + org.json.JSONObject.quote(incoming) + ")";
            incoming = null;
            web.post(new Runnable() {
                public void run() { web.evaluateJavascript(script, null); }
            });
        }
    }
    String clipboardText() {
        ClipboardManager manager = getSystemService(ClipboardManager.class);
        ClipData clip = manager.getPrimaryClip();
        if (clip == null || clip.getItemCount() == 0) return "";
        CharSequence text = clip.getItemAt(0).getText();
        return text == null ? "" : text.toString();
    }
    private boolean voiceLanguageReady;
    public void onInit(int result) {
        ready = result == TextToSpeech.SUCCESS;
        if (!ready) return;
        voice.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            public void onStart(String id) {}
            public void onDone(String id) { finished(id, true); }
            public void onError(String id) { finished(id, false); }
            public void onStop(String id, boolean interrupted) { finished(id, false); }
        });
    }
    private void finished(String id, boolean ok) {
        if (id == null || !id.matches("[0-9]+")) return;
        runOnUiThread(new Runnable() {
            public void run() {
                if (!isDestroyed()) web.evaluateJavascript("speechFinished(" + id + "," + ok + ")", null);
            }
        });
    }
    @Override public void onResume() {
        super.onResume();
        updates.resume();
        if (pageReady) web.evaluateJavascript("syncWidget();reminderStatus()",null);
    }
    @Override public void onPause() {
        updates.pause();
        web.evaluateJavascript("if(typeof pauseShadow==='function')pauseShadow();if(typeof pdfBooks!=='undefined')pdfBooks.flush()",null);
        if (ready) voice.stop();
        super.onPause();
    }
    @Override public void onRequestPermissionsResult(int code, String[] permissions, int[] results) {
        super.onRequestPermissionsResult(code,permissions,results);
        updates.permissionResult(code);
        if (code==7) {
            Reminder.schedule(this);
            message(Reminder.status(this));
            web.evaluateJavascript("reminderStatus()",null);
        }
    }
    // API 26–32 fallback. API 33+ registers the platform back dispatcher in onCreate.
    @android.annotation.SuppressLint("GestureBackNavigation")
    @Override public void onBackPressed() { web.evaluateJavascript("goBack()",null); }
    public void onDestroy() {
        if (voice != null) voice.shutdown();
        web.destroy();
        super.onDestroy();
    }
    void message(String text) { Toast.makeText(this,text,Toast.LENGTH_SHORT).show(); }
    private void applyTheme(boolean dark) {
        android.view.Window window = getWindow();
        int background = dark ? 0xff0c1c2d : 0xfff9f9f9;
        web.setBackgroundColor(background);
        window.getDecorView().setBackgroundColor(background);
        window.setStatusBarColor(background);
        window.setNavigationBarColor(dark ? 0xff152d44 : 0xfff9f9f9);
        android.view.View decor = window.getDecorView();
        int lightBars = android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR
                | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        int flags = decor.getSystemUiVisibility();
        decor.setSystemUiVisibility(dark ? flags & ~lightBars : flags | lightBars);
    }
    void command(String cmd, String value) {
        if (cmd.equals("theme")) applyTheme("dark".equals(value));
        if (cmd.equals("ready")) {
            pageReady = true;
            updates.check(false);
            deliverText();
        }
        if (cmd.equals("checkUpdates")) updates.check(true);
        if (cmd.equals("update")) updates.install();
        if (cmd.equals("copy")) {
            getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("VocPuppy", value));
        }
        if (cmd.equals("exit")) finish();
        if (cmd.equals("translate")) {
            Intent translate=new Intent("android.intent.action.PROCESS_TEXT");
            translate.setType("text/plain");
            translate.putExtra("android.intent.extra.PROCESS_TEXT", (CharSequence)value);
            translate.putExtra("android.intent.extra.PROCESS_TEXT_READONLY",false);
            Intent chooser = Intent.createChooser(translate,"Choose a dictionary or translator");
            chooser.putExtra(Intent.EXTRA_EXCLUDE_COMPONENTS,new ComponentName[]{getComponentName()});
            startActivityForResult(chooser,4);
        }
        if (cmd.equals("camera")) startActivityForResult(new Intent("android.media.action.IMAGE_CAPTURE"),3);
        if (cmd.equals("share")) {
            Intent send=new Intent("android.intent.action.SEND");
            send.setType("text/plain");
            send.putExtra("android.intent.extra.TEXT",value);
            startActivity(Intent.createChooser(send,"Share vocabulary"));
        }
        if (cmd.equals("url")) {
            Uri uri = Uri.parse(value);
            if (!"https".equals(uri.getScheme()) || !java.util.Arrays.asList(
                    "translate.google.com", "www.wordreference.com", "dictionary.cambridge.org",
                    "context.reverso.net", "en.wiktionary.org", "freedictionaryapi.com",
                    "creativecommons.org").contains(uri.getAuthority())) return;
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        }
        if (cmd.equals("stop") && ready) voice.stop();
        if (cmd.equals("lang") && ready) {
            voiceLanguageReady = voice.setLanguage(Locale.forLanguageTag(value)) >= 0;
            if (!voiceLanguageReady)
                message("Install a voice for this language in Android");
        }
        if (cmd.equals("rate") && ready) voice.setSpeechRate(Float.parseFloat(value));
        if (cmd.equals("shadow")) {
            try {
                org.json.JSONObject request = new org.json.JSONObject(value);
                String id = String.valueOf(request.getLong("id"));
                if (!ready || !voiceLanguageReady ||
                    voice.speak(request.getString("text"), TextToSpeech.QUEUE_FLUSH, null, id) == TextToSpeech.ERROR)
                    finished(id,false);
            } catch (org.json.JSONException e) { message("Could not play this sentence"); }
        }
        if (cmd.equals("say")) {
            if (ready) voice.speak(value,0,null,"milo");
            else message("Speech is not ready yet");
        }
        if (cmd.equals("file")) { title = value; data = new StringBuilder(); }
        if (cmd.equals("chunk")) data.append(value);
        if (cmd.equals("save")) {
            Intent i = new Intent("android.intent.action.CREATE_DOCUMENT");
            i.addCategory("android.intent.category.OPENABLE");
            i.setType(title.endsWith(".json") ? "application/json" : "text/csv");
            i.putExtra("android.intent.extra.TITLE",title);
            startActivityForResult(i,2);
        }
        if (cmd.equals("automatic")) updates.automatic="true".equals(value);
        if (cmd.equals("assistantEndpoint")) assistantEndpoint=value;
        if (cmd.equals("widget")) {
            SharedPreferences.Editor prefs = getSharedPreferences("widget",MODE_PRIVATE).edit().remove("list");
            if (value.isEmpty()) {
                prefs.remove(WordWidget.PREVIEWS);
                getSystemService(NotificationManager.class).cancel(9);
            } else prefs.putString(WordWidget.PREVIEWS,value);
            prefs.apply();
            WordWidget.update(this);
        }
        if (cmd.equals("alarm")) {
            try {
                org.json.JSONObject request = new org.json.JSONObject(value);
                String time = request.getString("time");
                if (!time.isEmpty() && !time.matches("(?:[01][0-9]|2[0-3]):[0-5][0-9]")) return;
                getSharedPreferences("widget",MODE_PRIVATE).edit().putString("alarm",time).apply();
                Reminder.schedule(this);
                if (request.optBoolean("request") && !time.isEmpty() && Build.VERSION.SDK_INT>=33
                    && checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
                       != android.content.pm.PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS},7);
            } catch (org.json.JSONException e) { message("Could not schedule reminder"); }
        }
    }
    public void onActivityResult(int request,int result,Intent i) {
        super.onActivityResult(request,result,i);
        if (request==4 && result==-1 && i!=null) {
            CharSequence translation=i.getCharSequenceExtra("android.intent.extra.PROCESS_TEXT");
            if (translation!=null)
                web.evaluateJavascript("translated("+org.json.JSONObject.quote(translation.toString())+")",null);
        }
        if (request==3 && result==-1 && i!=null) {
            Bitmap thumb=(Bitmap)i.getParcelableExtra("data");
            if (thumb!=null) {
                new Thread(() -> {
                    ByteArrayOutputStream stream=new ByteArrayOutputStream();
                    thumb.compress(Bitmap.CompressFormat.JPEG,90,stream);
                    String jpeg=Base64.encodeToString(stream.toByteArray(),Base64.NO_WRAP);
                    runOnUiThread(() -> {
                        if (!isDestroyed()) web.evaluateJavascript("if(document.getElementById('photo'))setPhoto('data:image/jpeg;base64,"+jpeg+"')",null);
                    });
                },"Card photo").start();
            } else message("Choose a photo from your gallery");
        }
        if (request==1 && pending!=null) {
            ClipData files = result==RESULT_OK && i!=null ? i.getClipData() : null;
            if (files!=null && files.getItemCount()>0) {
                java.util.List<Uri> uris = new java.util.ArrayList<>();
                for (int n=0;n<files.getItemCount();n++) {
                    Uri uri = files.getItemAt(n).getUri();
                    if (uri!=null && "content".equals(uri.getScheme())) uris.add(uri);
                }
                pending.onReceiveValue(uris.isEmpty()?null:uris.toArray(new Uri[0]));
            } else pending.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,i));
            pending = null;
        }
        if (request==2 && result==-1 && i!=null && data!=null) {
            try {
                OutputStream out=getContentResolver().openOutputStream(i.getData());
                out.write(data.toString().getBytes("UTF-8"));
                out.close();
                message("File saved");
            } catch(Exception e) { message("Could not save the file"); }
        }
        if (request==2) data=null;
    }
}
