package io.github.yevfrat.moliyaviyreja;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowInsetsController;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

/**
 * Moliyaviy reja: veb-ilovani (assets/www) telefonning o'zida, internetsiz ochadigan oddiy qobiq.
 *
 * - Sayt fayllari APK ichida turadi va soxta https manzildan (HOST) beriladi; tashqariga hech qanday so'rov chiqmaydi
 *   (manifestda INTERNET ruxsati ham yo'q).
 * - Ma'lumotlar WebView'ning localStorage'ida saqlanadi. HOST manzilini hech qachon o'zgartirmang:
 *   brauzer saqlashni manzil bo'yicha ajratadi, o'zgarsa foydalanuvchi ma'lumotlari yo'qoladi.
 * - Zaxira nusxani saqlash va tiklash tizimning fayl oynalari orqali ishlaydi (hech qanday ruxsat so'ralmaydi).
 */
public class MainActivity extends Activity {

    private static final String HOST = "appassets.androidplatform.net";
    private static final String START_URL = "https://" + HOST + "/index.html";
    private static final int REQ_PICK = 1001;
    private static final int REQ_SAVE = 1002;

    private WebView web;
    private SharedPreferences prefs;
    private ValueCallback<Uri[]> fileCallback;
    private byte[] pendingBytes;
    private String pendingName = "";

    // ------------------------------------------------------------------ hayot sikli

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        prefs = getSharedPreferences("app", MODE_PRIVATE);

        boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
        // oxirgi ishlatilgan ilova rangi (bo'lmasa tizim rejimiga qarab): ochilishda oq miltillash bo'lmasligi uchun
        int bg = prefs.getInt("bg", night ? 0xFF0A1120 : 0xFFF2F4F9);
        boolean dark = prefs.getBoolean("dark", night);

        web = new WebView(this);
        web.setBackgroundColor(bg);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        if (Build.VERSION.SDK_INT >= 26) {
            // moliyaviy maydonlarni avtoto'ldirish xizmatlariga ko'rsatmaymiz
            web.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        }
        setContentView(web);
        applyBars(bg, dark);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setGeolocationEnabled(false);

        // ilova yangilanganda eski kesh qolib ketmasin
        int vc = versionCode();
        if (prefs.getInt("vc", -1) != vc) {
            web.clearCache(true);
            prefs.edit().putInt("vc", vc).apply();
        }

        web.addJavascriptInterface(new Bridge(), "NativeApp");
        web.setWebViewClient(new Client());
        web.setWebChromeClient(new Chrome());

        if (state == null || web.restoreState(state) == null) {
            web.loadUrl(START_URL);
        }
    }

    @Override
    protected void onPause() {
        if (web != null) {
            // kutilayotgan o'zgarishlarni darhol saqlab qo'yamiz (ilova orqa fonga ketadi)
            web.evaluateJavascript("window.__nativeFlush&&window.__nativeFlush()", null);
            web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    @Override
    protected void onDestroy() {
        if (web != null) {
            web.removeJavascriptInterface("NativeApp");
            web.stopLoading();
            web.destroy();
            web = null;
        }
        super.onDestroy();
    }

    /** "Orqaga": avval sahifa o'zi hal qiladi (oynani yopadi yoki bosh sahifaga qaytadi), bo'lmasa ilovadan chiqiladi. */
    @Override
    public void onBackPressed() {
        if (web == null) {
            super.onBackPressed();
            return;
        }
        web.evaluateJavascript(
                "(function(){try{return !!(window.__nativeBack&&window.__nativeBack());}catch(e){return false;}})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (!"true".equals(value)) MainActivity.super.onBackPressed();
                    }
                });
    }

    // ------------------------------------------------------------------ fayl oynalaridan natija

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        if (req == REQ_PICK) {
            Uri[] result = null;
            if (res == RESULT_OK && data != null && data.getData() != null) {
                result = new Uri[]{data.getData()};
            }
            if (fileCallback != null) {
                fileCallback.onReceiveValue(result); // bekor qilinganda ham null bilan javob berish shart
                fileCallback = null;
            }
            return;
        }
        if (req == REQ_SAVE) {
            byte[] bytes = pendingBytes;
            String name = pendingName;
            pendingBytes = null;
            if (res != RESULT_OK || data == null || data.getData() == null || bytes == null) {
                notifySaved("cancel", name);
                return;
            }
            boolean ok = false;
            try {
                OutputStream os = getContentResolver().openOutputStream(data.getData(), "wt");
                if (os != null) {
                    try {
                        os.write(bytes);
                        os.flush();
                        ok = true;
                    } finally {
                        os.close();
                    }
                }
            } catch (IOException | RuntimeException e) {
                ok = false;
            }
            notifySaved(ok ? "ok" : "error", name);
            return;
        }
        super.onActivityResult(req, res, data);
    }

    private void startSave(String name, String mime, byte[] data) {
        pendingBytes = data;
        pendingName = name;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType(mime);
        i.putExtra(Intent.EXTRA_TITLE, name);
        try {
            startActivityForResult(i, REQ_SAVE);
        } catch (ActivityNotFoundException e) {
            pendingBytes = null;
            notifySaved("error", name);
        }
    }

    private void notifySaved(String status, String name) {
        if (web == null) return;
        web.evaluateJavascript("window.__nativeSaved&&window.__nativeSaved("
                + JSONObject.quote(status) + "," + JSONObject.quote(name) + ")", null);
    }

    private void openExternal(Uri u) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, u));
        } catch (ActivityNotFoundException e) {
            Toast.makeText(this, "Havolani ochib bo'lmadi", Toast.LENGTH_SHORT).show();
        }
    }

    // ------------------------------------------------------------------ tizim panellari rangi

    private void applyBars(int color, boolean dark) {
        Window w = getWindow();
        w.setStatusBarColor(color);
        w.setNavigationBarColor(color);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                int mask = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                        | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(dark ? 0 : mask, mask);
            }
        } else {
            View d = w.getDecorView();
            int f = d.getSystemUiVisibility();
            if (dark) {
                f &= ~(View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            } else {
                if (Build.VERSION.SDK_INT >= 23) f |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
                if (Build.VERSION.SDK_INT >= 26) f |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            }
            d.setSystemUiVisibility(f);
        }
    }

    @SuppressWarnings("deprecation")
    private int versionCode() {
        try {
            return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
        } catch (Exception e) {
            return 0;
        }
    }

    private String versionName() {
        try {
            String v = getPackageManager().getPackageInfo(getPackageName(), 0).versionName;
            return v == null ? "" : v;
        } catch (Exception e) {
            return "";
        }
    }

    // ------------------------------------------------------------------ APK ichidagi fayllarni berish

    private static boolean isTextual(String mime) {
        return mime.startsWith("text/") || mime.contains("javascript") || mime.contains("json") || mime.contains("svg");
    }

    private static String mimeOf(String path) {
        String s = path.toLowerCase(Locale.ROOT);
        if (s.endsWith(".html") || s.endsWith(".htm")) return "text/html";
        if (s.endsWith(".js") || s.endsWith(".mjs")) return "text/javascript";
        if (s.endsWith(".css")) return "text/css";
        if (s.endsWith(".json")) return "application/json";
        if (s.endsWith(".webmanifest")) return "application/manifest+json";
        if (s.endsWith(".svg")) return "image/svg+xml";
        if (s.endsWith(".png")) return "image/png";
        if (s.endsWith(".jpg") || s.endsWith(".jpeg")) return "image/jpeg";
        if (s.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
    }

    private static WebResourceResponse status(int code, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", code, reason,
                new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
    }

    private WebResourceResponse asset(String path) {
        if (path == null || path.length() == 0 || "/".equals(path)) path = "/index.html";
        if (path.contains("..") || path.contains("//")) return status(403, "Forbidden");
        try {
            InputStream in = getAssets().open("www" + path);
            String mime = mimeOf(path);
            WebResourceResponse r = new WebResourceResponse(mime, isTextual(mime) ? "UTF-8" : null, in);
            Map<String, String> h = new HashMap<String, String>();
            h.put("Cache-Control", "no-cache");
            r.setResponseHeaders(h);
            return r;
        } catch (IOException e) {
            return status(404, "Not Found");
        }
    }

    private void showFallback() {
        if (web == null) return;
        web.loadDataWithBaseURL(null,
                "<meta name='viewport' content='width=device-width,initial-scale=1'>"
                        + "<body style='font:16px sans-serif;padding:24px'><h3>Ilovani ochib bo'lmadi</h3>"
                        + "<p>Ilovani qayta o'rnatib ko'ring.</p></body>",
                "text/html", "UTF-8", null);
    }

    // ------------------------------------------------------------------ WebView mijozlari

    private final class Client extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri u = request.getUrl();
            String scheme = u.getScheme();
            if ("https".equals(scheme) && HOST.equals(u.getHost())) return asset(u.getPath());
            // boshqa har qanday tarmoq so'rovi bloklanadi (sayt tashqariga hech narsa yubormaydi)
            if ("http".equals(scheme) || "https".equals(scheme)) return status(403, "Forbidden");
            return null;
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri u = request.getUrl();
            if ("https".equals(u.getScheme()) && HOST.equals(u.getHost())) return false;
            openExternal(u); // masalan GitHub havolasi: tizim brauzerida ochiladi
            return true;
        }

        @Override
        public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
            if (request.isForMainFrame()) showFallback();
        }

        @Override
        public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            recreate(); // sahifa jarayoni o'chib qolsa, ilovani yangidan boshlaymiz (ma'lumotlar localStorage'da)
            return true;
        }
    }

    private final class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
            if (fileCallback != null) fileCallback.onReceiveValue(null);
            fileCallback = callback;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*"); // ba'zi fayl boshqaruvchilari .json ni "application/json" deb tanimaydi
            try {
                startActivityForResult(Intent.createChooser(i, "Zaxira nusxa faylini tanlang"), REQ_PICK);
            } catch (ActivityNotFoundException e) {
                fileCallback = null;
                callback.onReceiveValue(null);
            }
            return true;
        }
    }

    // ------------------------------------------------------------------ sahifa chaqiradigan funksiyalar (window.NativeApp)

    private final class Bridge {
        @JavascriptInterface
        public String platform() {
            return "android";
        }

        @JavascriptInterface
        public String version() {
            return versionName();
        }

        /** Veb-ilova mavzusi o'zgarganda: holat paneli va pastki panel rangi. */
        @JavascriptInterface
        public void setTheme(String bg, final boolean dark) {
            final int color;
            try {
                color = Color.parseColor(bg) | 0xFF000000;
            } catch (RuntimeException e) {
                return;
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (web == null) return;
                    prefs.edit().putInt("bg", color).putBoolean("dark", dark).apply();
                    web.setBackgroundColor(color);
                    applyBars(color, dark);
                }
            });
        }

        /** Matnli faylni saqlash: tizimning "Saqlash" oynasi ochiladi, natija window.__nativeSaved orqali qaytadi. */
        @JavascriptInterface
        public void saveFile(String name, String mime, String text) {
            final String safeName = (name == null || name.trim().length() == 0) ? "fayl.json" : name;
            final String type = (mime == null || mime.length() == 0) ? "application/octet-stream" : mime;
            final byte[] data = text == null ? new byte[0] : text.getBytes(StandardCharsets.UTF_8);
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    startSave(safeName, type, data);
                }
            });
        }
    }
}
