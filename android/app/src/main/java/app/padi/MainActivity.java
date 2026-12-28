package app.padi;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.graphics.Bitmap;
import android.graphics.Rect;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Base64;
import android.view.Choreographer;
import android.view.PixelCopy;
import android.view.View;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.JavaScriptReplyProxy;
import androidx.webkit.WebSettingsCompat;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.io.ByteArrayOutputStream;
import java.util.Collections;
import org.json.JSONObject;

/** Shows the Padi web app and gives it the things a browser tab cannot do: a picture of the video, and real full screen. */
public class MainActivity extends Activity {
    static final String ORIGIN = "https://roosoufranklin.github.io", HOME = ORIGIN + "/padi/";
    static final int PICK = 7;
    WebView web;
    private ValueCallback<Uri[]> picking;
    private boolean shooting;
    private final Handler ui = new Handler(Looper.getMainLooper());

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.bg));
        setContentView(web);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        // Do not send the app's name with every request
        if (WebViewFeature.isFeatureSupported(WebViewFeature.REQUESTED_WITH_HEADER_ALLOW_LIST)) WebSettingsCompat.setRequestedWithHeaderOriginAllowList(s, Collections.emptySet());
        // Only Padi's own page can talk to the app. The YouTube frame inside it cannot.
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER))
            WebViewCompat.addWebMessageListener(web, "PadiApp", Collections.singleton(ORIGIN), (v, m, origin, main, reply) -> { if (main) handle(m.getData(), reply); });
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (!r.isForMainFrame() || u.toString().startsWith(HOME)) return false;
                if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadDataWithBaseURL(null, "<meta name=viewport content='width=device-width'><body style='background:#07080c;color:#fff;font:18px sans-serif;display:grid;place-content:center;height:90vh;text-align:center'><p>Padi needs the internet the first time.</p><p><a style='color:#8ab4ff' href='" + HOME + "'>Try again</a></p>", "text/html", "utf-8", null);
            }
            @Override public boolean onRenderProcessGone(WebView v, android.webkit.RenderProcessGoneDetail d) { recreate(); return true; }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picking != null) picking.onReceiveValue(null);
                picking = cb;
                try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*").putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true), PICK); } catch (Exception e) { picking = null; return false; }
                return true;
            }
        });
        web.loadUrl(HOME);
    }

    private void handle(String text, JavaScriptReplyProxy reply) {
        try {
            JSONObject m = new JSONObject(text);
            switch (m.optString("a")) {
                case "shot": shoot(m, reply); break;
                case "full": full(m.optBoolean("on"), m.optBoolean("turn")); break;
                case "awake": if (m.optBoolean("on")) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); break;
            }
        } catch (Exception ignored) { }
    }

    /** Copies the part of the window where the video is. */
    private void shoot(JSONObject m, JavaScriptReplyProxy reply) {
        int id = m.optInt("id");
        if (shooting || m.optDouble("W", 0) <= 0) { answer(reply, id, null, "busy"); return; }
        double k = web.getWidth() / m.optDouble("W");
        int[] at = new int[2];
        web.getLocationInWindow(at);
        Rect r = new Rect((int) Math.round(at[0] + m.optDouble("l") * k), (int) Math.round(at[1] + m.optDouble("t") * k), (int) Math.round(at[0] + (m.optDouble("l") + m.optDouble("w")) * k), (int) Math.round(at[1] + (m.optDouble("t") + m.optDouble("h")) * k));
        if (!r.intersect(at[0], at[1], at[0] + web.getWidth(), at[1] + web.getHeight()) || r.width() < 40 || r.height() < 40) { answer(reply, id, null, "offscreen"); return; }
        shooting = true;
        // Video can be drawn on a separate plane that a window copy misses. A hardware layer makes it part of the page for a moment.
        web.setLayerType(View.LAYER_TYPE_HARDWARE, null);
        frames(5, () -> {
            Bitmap b = Bitmap.createBitmap(r.width(), r.height(), Bitmap.Config.ARGB_8888);
            try {
                PixelCopy.request(getWindow(), r, b, code -> {
                    web.setLayerType(View.LAYER_TYPE_NONE, null);
                    shooting = false;
                    if (code != PixelCopy.SUCCESS) { answer(reply, id, null, "copy " + code); return; }
                    boolean blank = blank(b);
                    new Thread(() -> {
                        Bitmap o = b;
                        if (b.getWidth() > 1600) o = Bitmap.createScaledBitmap(b, 1600, Math.round(1600f * b.getHeight() / b.getWidth()), true);
                        ByteArrayOutputStream out = new ByteArrayOutputStream();
                        o.compress(Bitmap.CompressFormat.JPEG, 88, out);
                        String data = Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
                        ui.post(() -> answer(reply, id, data, blank ? "blank" : null));
                    }).start();
                }, ui);
            } catch (Exception e) { web.setLayerType(View.LAYER_TYPE_NONE, null); shooting = false; answer(reply, id, null, "error"); }
        });
    }

    private static void frames(int n, Runnable then) { if (n == 0) then.run(); else Choreographer.getInstance().postFrameCallback(t -> frames(n - 1, then)); }

    /** True when the middle of the picture is one flat, near-black colour. */
    static boolean blank(Bitmap b) {
        for (int i = 1; i < 24; i++) for (int j = 1; j < 14; j++) { int c = b.getPixel(b.getWidth() * i / 24, b.getHeight() * j / 14); if ((c >> 16 & 255) > 14 || (c >> 8 & 255) > 14 || (c & 255) > 14) return false; }
        return true;
    }

    private static void answer(JavaScriptReplyProxy reply, int id, String data, String error) {
        try { JSONObject o = new JSONObject().put("id", id); if (data != null) o.put("data", data); if (error != null) o.put("error", error); reply.postMessage(o.toString()); } catch (Exception ignored) { }
    }

    @SuppressWarnings("deprecation")
    private void full(boolean on, boolean turn) {
        getWindow().getDecorView().setSystemUiVisibility(on ? View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY : normal());
        setRequestedOrientation(on && !turn ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
    }

    @SuppressWarnings("deprecation")
    private int normal() { return getResources().getBoolean(R.bool.light) ? View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0; }

    @Override protected void onActivityResult(int code, int result, Intent d) {
        if (code != PICK || picking == null) return;
        Uri[] u = null;
        if (result == RESULT_OK && d != null) {
            if (d.getClipData() != null) { u = new Uri[d.getClipData().getItemCount()]; for (int i = 0; i < u.length; i++) u[i] = d.getClipData().getItemAt(i).getUri(); }
            else if (d.getData() != null) u = new Uri[]{d.getData()};
        }
        picking.onReceiveValue(u);
        picking = null;
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        web.evaluateJavascript("!!(window.padiBack && padiBack())", v -> { if ("true".equals(v)) return; if (web.canGoBack()) web.goBack(); else moveTaskToBack(true); });
    }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }
}
