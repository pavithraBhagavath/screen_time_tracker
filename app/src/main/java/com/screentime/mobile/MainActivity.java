package com.screentime.mobile;

import android.app.AppOpsManager;
import android.app.Activity;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.Process;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {
    private WebView webView;
    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        webView.setWebViewClient(new WebViewClient());
        webView.addJavascriptInterface(new UsageBridge(), "AndroidUsage");
        setContentView(webView);
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (webView != null) {
            webView.postDelayed(() -> webView.evaluateJavascript(
                    "window.ScreenTime && window.ScreenTime.onResume()", null), 250);
        }
    }

    @Override
    protected void onDestroy() {
        executor.shutdown();
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidUsage");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private boolean hasUsageAccess() {
        AppOpsManager appOps = (AppOpsManager) getSystemService(Context.APP_OPS_SERVICE);
        int mode = appOps.checkOpNoThrow(
                AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(),
                getPackageName());
        return mode == AppOpsManager.MODE_ALLOWED;
    }

    private JSONObject readUsage(String requestedPeriod) throws Exception {
        String period = requestedPeriod == null ? "daily" : requestedPeriod.toLowerCase(Locale.ROOT);
        Calendar now = Calendar.getInstance();
        long end = now.getTimeInMillis();
        Calendar start = (Calendar) now.clone();
        Calendar trendStart = (Calendar) now.clone();
        int bucketCount;
        String bucketFormat;

        if ("yearly".equals(period)) {
            start.set(Calendar.DAY_OF_YEAR, 1);
            start.set(Calendar.HOUR_OF_DAY, 0);
            start.set(Calendar.MINUTE, 0);
            start.set(Calendar.SECOND, 0);
            start.set(Calendar.MILLISECOND, 0);
            trendStart = (Calendar) start.clone();
            bucketCount = 12;
            bucketFormat = "MMM";
        } else if ("monthly".equals(period)) {
            start.set(Calendar.DAY_OF_MONTH, 1);
            start.set(Calendar.HOUR_OF_DAY, 0);
            start.set(Calendar.MINUTE, 0);
            start.set(Calendar.SECOND, 0);
            start.set(Calendar.MILLISECOND, 0);
            trendStart = (Calendar) start.clone();
            bucketCount = now.get(Calendar.DAY_OF_MONTH);
            bucketFormat = "d";
        } else {
            period = "daily";
            start.set(Calendar.HOUR_OF_DAY, 0);
            start.set(Calendar.MINUTE, 0);
            start.set(Calendar.SECOND, 0);
            start.set(Calendar.MILLISECOND, 0);
            trendStart = (Calendar) now.clone();
            trendStart.add(Calendar.DAY_OF_YEAR, -6);
            trendStart.set(Calendar.HOUR_OF_DAY, 0);
            trendStart.set(Calendar.MINUTE, 0);
            trendStart.set(Calendar.SECOND, 0);
            trendStart.set(Calendar.MILLISECOND, 0);
            bucketCount = 7;
            bucketFormat = "EEE";
        }

        UsageStatsManager manager = (UsageStatsManager) getSystemService(Context.USAGE_STATS_SERVICE);
        List<UsageStats> appStats = manager.queryUsageStats(
                UsageStatsManager.INTERVAL_DAILY, start.getTimeInMillis(), end);
        Map<String, Long> totals = new HashMap<>();
        if (appStats != null) {
            for (UsageStats stats : appStats) {
                long duration = stats.getTotalTimeInForeground();
                if (duration > 0) {
                    totals.put(stats.getPackageName(),
                            totals.getOrDefault(stats.getPackageName(), 0L) + duration);
                }
            }
        }

        PackageManager packageManager = getPackageManager();
        List<Map.Entry<String, Long>> sortedApps = new ArrayList<>(totals.entrySet());
        Collections.sort(sortedApps, (left, right) -> Long.compare(right.getValue(), left.getValue()));
        JSONArray apps = new JSONArray();
        long total = 0;
        for (Map.Entry<String, Long> entry : sortedApps) {
            total += entry.getValue();
            JSONObject item = new JSONObject();
            item.put("packageName", entry.getKey());
            item.put("appName", applicationName(packageManager, entry.getKey()));
            item.put("totalTimeMillis", entry.getValue());
            apps.put(item);
        }

        JSONArray buckets = new JSONArray();
        Calendar cursor = (Calendar) trendStart.clone();
        SimpleDateFormat labelFormat = new SimpleDateFormat(bucketFormat, Locale.getDefault());
        for (int i = 0; i < bucketCount; i++) {
            JSONObject item = new JSONObject();
            item.put("label", labelFormat.format(cursor.getTime()));
            Calendar next = (Calendar) cursor.clone();
            if ("MMM".equals(bucketFormat)) next.add(Calendar.MONTH, 1);
            else next.add(Calendar.DAY_OF_YEAR, 1);
            long bucketEnd = Math.min(next.getTimeInMillis(), end);
            long bucketTotal = cursor.getTimeInMillis() < end
                    ? totalUsageBetween(manager, cursor.getTimeInMillis(), bucketEnd) : 0L;
            item.put("totalTimeMillis", bucketTotal);
            buckets.put(item);
            cursor = next;
        }

        JSONObject result = new JSONObject();
        result.put("ok", true);
        result.put("period", period);
        result.put("totalTimeMillis", total);
        result.put("apps", apps);
        result.put("buckets", buckets);
        return result;
    }

    private long totalUsageBetween(UsageStatsManager manager, long start, long end) {
        List<UsageStats> statsList = manager.queryUsageStats(
                UsageStatsManager.INTERVAL_DAILY, start, end);
        long total = 0L;
        if (statsList != null) {
            for (UsageStats stats : statsList) {
                total += stats.getTotalTimeInForeground();
            }
        }
        return total;
    }

    private String applicationName(PackageManager packageManager, String packageName) {
        try {
            ApplicationInfo info = packageManager.getApplicationInfo(packageName, 0);
            return packageManager.getApplicationLabel(info).toString();
        } catch (PackageManager.NameNotFoundException exception) {
            return packageName;
        }
    }

    private class UsageBridge {
        UsageBridge() {
        }

        @JavascriptInterface
        public boolean hasUsageAccess() {
            return MainActivity.this.hasUsageAccess();
        }

        @JavascriptInterface
        public void openUsageAccessSettings() {
            mainHandler.post(() -> {
                Intent intent = new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS);
                startActivity(intent);
            });
        }

        @JavascriptInterface
        public void requestUsageStats(String period) {
            if (!hasUsageAccess()) {
                JSONObject result = new JSONObject();
                try {
                    result.put("ok", false);
                    result.put("error", "permission");
                } catch (Exception exception) {
                    throw new IllegalStateException(exception);
                }
                deliver(result);
                return;
            }
            executor.execute(() -> {
                JSONObject result;
                try {
                    result = readUsage(period);
                } catch (Exception exception) {
                    result = new JSONObject();
                    try {
                        result.put("ok", false);
                        result.put("error", exception.getMessage() == null
                                ? "Unable to read usage statistics" : exception.getMessage());
                    } catch (Exception jsonException) {
                        throw new IllegalStateException(jsonException);
                    }
                }
                deliver(result);
            });
        }

        private void deliver(JSONObject result) {
            mainHandler.post(() -> {
                if (webView != null) {
                    webView.evaluateJavascript(
                            "window.ScreenTime && window.ScreenTime.onUsageStats("
                                    + JSONObject.quote(result.toString()) + ")", null);
                }
            });
        }
    }
}
