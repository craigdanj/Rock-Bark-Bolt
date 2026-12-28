package com.rockbarkbolt.game;

import android.app.Activity;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** One full-screen page. The game itself is in assets, and nothing is loaded from the network. Matches over Wi-Fi go through Wifi. */
public class MainActivity extends Activity {
  private WebView web;
  private Wifi wifi;

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    if (Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = getWindow().getAttributes();
      p.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
          ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(p);
    }
    web = new WebView(this);
    web.setBackgroundColor(0xff17121a);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    s.setSupportZoom(false);
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setHapticFeedbackEnabled(false);
    web.setOnLongClickListener(v -> true);
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { return true; }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    wifi = new Wifi(this, (kind, id, text) -> runOnUiThread(() -> { if (!isDestroyed()) web.evaluateJavascript("globalThis.K && K.wifi && K.wifi('" + kind + "'," + id + "," + org.json.JSONObject.quote(text) + ")", null); }));
    web.addJavascriptInterface(wifi, "Wifi"); // the page can only be the one in assets
    setContentView(web);
    web.loadUrl("file:///android_asset/index.html");
    fullScreen();
  }

  private void fullScreen() {
    if (Build.VERSION.SDK_INT >= 30) {
      getWindow().setDecorFitsSystemWindows(false);
      WindowInsetsController c = getWindow().getInsetsController();
      if (c != null) {
        c.hide(WindowInsets.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
      }
    } else {
      getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
          | View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }
  }

  @Override public void onWindowFocusChanged(boolean on) { super.onWindowFocusChanged(on); if (on) fullScreen(); }

  @Override protected void onPause() { web.evaluateJavascript("K.sleep()", r -> { if (!isResumedNow) web.onPause(); }); isResumedNow = false; super.onPause(); }

  @Override protected void onResume() { super.onResume(); isResumedNow = true; web.onResume(); web.evaluateJavascript("globalThis.K && K.wake && K.wake()", null); }

  private boolean isResumedNow;

  @Override protected void onDestroy() { wifi.stop(); web.destroy(); super.onDestroy(); }

  // The page decides what Back means, and answers false on the main menu, where it leaves the app.
  @Override public void onBackPressed() { web.evaluateJavascript("K.back()", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
}
