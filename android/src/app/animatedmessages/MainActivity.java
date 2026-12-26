package app.animatedmessages;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.*;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import java.io.*;
import java.util.*;
import org.json.JSONObject;

/** One screen that shows the app's own pages, and lends them Share, WhatsApp and Save to Gallery. */
public class MainActivity extends Activity {
  // A made-up address that Android reserves for this purpose. The app has no internet permission.
  private static final String HOST = "appassets.androidplatform.net", HOME = "https://" + HOST + "/";
  private WebView web; private boolean ready; private String text;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    if ((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0) WebView.setWebContentsDebuggingEnabled(true);
    web = new WebView(this); web.setBackgroundColor(getColor(R.color.back)); setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setSupportZoom(false); s.setTextZoom(100);
    web.addJavascriptInterface(new Bridge(), "AnimatedPhone");
    web.setWebViewClient(new Client());
    web.setOnApplyWindowInsetsListener((v, in) -> { pad(in); return in; });
    if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::back);
    if (state == null) take(getIntent());
    web.loadUrl(HOME);
  }
  /** Back first closes the list of ready messages, then leaves the app. */
  private void back() { web.evaluateJavascript("!!(window.goBack&&goBack())", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
  @Override public void onBackPressed() { back(); }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); take(i); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
  // Light and dark can change while the app is open.
  @Override public void onConfigurationChanged(Configuration c) { super.onConfigurationChanged(c); if (Build.VERSION.SDK_INT >= 33) recreateIfNight(c); }
  private int night = -1;
  private void recreateIfNight(Configuration c) { int n = c.uiMode & Configuration.UI_MODE_NIGHT_MASK; if (night != -1 && night != n) { night = n; recreate(); } night = n; }

  /** Text shared to the app, or selected in another app and sent with "Animate". */
  private void take(Intent i) {
    if (i == null) return;
    CharSequence t = Intent.ACTION_PROCESS_TEXT.equals(i.getAction()) ? i.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT) : Intent.ACTION_SEND.equals(i.getAction()) ? i.getCharSequenceExtra(Intent.EXTRA_TEXT) : null;
    if (t != null) { text = t.toString(); give(); }
  }
  private void give() { if (ready && text != null) { web.evaluateJavascript("window.takeText&&takeText(" + JSONObject.quote(text) + ")", null); text = null; } }

  @SuppressWarnings("deprecation") private void pad(WindowInsets in) {
    View box = (View) web.getParent();
    if (Build.VERSION.SDK_INT >= 30) { Insets i = in.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()); if (Build.VERSION.SDK_INT >= 35) box.setPadding(i.left, i.top, i.right, i.bottom); }
  }

  private class Client extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl(); if (!HOST.equals(u.getHost())) return null;
      String p = u.getPath() == null || u.getPath().equals("/") ? "/index.html" : u.getPath();
      try {
        InputStream in = getAssets().open("www" + p); Map<String, String> h = new HashMap<>(); h.put("Cache-Control", "no-cache");
        String t = p.endsWith(".html") ? "text/html" : p.endsWith(".js") ? "text/javascript" : p.endsWith(".css") ? "text/css" : p.endsWith(".svg") ? "image/svg+xml" : "text/plain";
        return new WebResourceResponse(t, "utf-8", 200, "OK", h, in);
      } catch (IOException e) { return new WebResourceResponse("text/plain", "utf-8", 404, "Not found", new HashMap<>(), new ByteArrayInputStream(new byte[0])); }
    }
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return !HOST.equals(r.getUrl().getHost()); }
    @Override public void onPageFinished(WebView v, String url) { ready = true; give(); }
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
  }

  private String whatsApp() {
    for (String p : new String[]{"com.whatsapp", "com.whatsapp.w4b"}) try { getPackageManager().getPackageInfo(p, 0); return p; } catch (PackageManager.NameNotFoundException e) { /* try the next */ }
    return null;
  }

  private class Bridge {
    @JavascriptInterface public boolean hasWhatsApp() { return whatsApp() != null; }

    @JavascriptInterface public String send(String data, String format, String how) {
      try {
        boolean mp4 = "mp4".equals(format); String type = mp4 ? "video/mp4" : "image/gif", name = "message-" + System.currentTimeMillis() + (mp4 ? ".mp4" : ".gif");
        byte[] bytes = Base64.decode(data, Base64.DEFAULT);
        if ("save".equals(how)) { gallery(bytes, name, type, mp4); return "ok"; }
        File dir = Shared.folder(MainActivity.this); dir.mkdirs();
        File[] old = dir.listFiles(); if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 86400000L) f.delete();
        try (OutputStream o = new FileOutputStream(new File(dir, name))) { o.write(bytes); }
        Uri u = Uri.parse("content://" + Shared.AUTHORITY + "/" + name);
        Intent i = new Intent(Intent.ACTION_SEND).setType(type).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        i.setClipData(ClipData.newUri(getContentResolver(), "Animated message", u));
        String wa = "whatsapp".equals(how) ? whatsApp() : null;
        Intent go = wa != null ? i.setPackage(wa) : Intent.createChooser(i, null).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        runOnUiThread(() -> { try { startActivity(go); } catch (ActivityNotFoundException e) { /* the app was just removed */ } });
        return "ok";
      } catch (IOException | RuntimeException e) { android.util.Log.w("animated", e); return "failed"; }
    }

    private void gallery(byte[] bytes, String name, String type, boolean mp4) throws IOException {
      ContentResolver r = getContentResolver(); ContentValues v = new ContentValues();
      v.put(MediaStore.MediaColumns.DISPLAY_NAME, name); v.put(MediaStore.MediaColumns.MIME_TYPE, type); v.put(MediaStore.MediaColumns.IS_PENDING, 1);
      v.put(MediaStore.MediaColumns.RELATIVE_PATH, (mp4 ? Environment.DIRECTORY_MOVIES : Environment.DIRECTORY_PICTURES) + "/Animated Messages");
      Uri u = r.insert(mp4 ? MediaStore.Video.Media.EXTERNAL_CONTENT_URI : MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
      if (u == null) throw new IOException("no gallery");
      try (OutputStream o = r.openOutputStream(u)) { o.write(bytes); } catch (IOException e) { r.delete(u, null, null); throw e; }
      v.clear(); v.put(MediaStore.MediaColumns.IS_PENDING, 0); r.update(u, v, null, null);
    }
  }
}
