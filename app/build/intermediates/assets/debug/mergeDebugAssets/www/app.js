const state = {
  page: "dashboard",
  reportPeriod: "daily",
  data: {},
  loading: {},
  usageAccess: false,
  error: "preview",
  limits: JSON.parse(localStorage.getItem("screenTimeLimits") || "{}")
};

const appStyles = {
  youtube: "youtube",
  instagram: "instagram",
  chrome: "chrome",
  leetcode: "leetcode",
  spotify: "spotify"
};
const iconSearch = `<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/></svg>`;

function formatDuration(milliseconds) {
  const minutes = Math.floor(Math.max(0, milliseconds) / 60000);
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return hours ? `${hours}h ${remainder}m` : `${remainder}m`;
}

function toApps(data) {
  return (data && data.apps || []).map(item => {
    const name = item.appName || item.packageName;
    const short = name.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase();
    const className = appStyles[name.toLowerCase()] || "";
    return {
      ...item,
      name,
      short,
      className,
      time: formatDuration(item.totalTimeMillis)
    };
  });
}

function appIcon(app) {
  return `<div class="app-icon ${app.className || ""}">${app.short || "?"}</div>`;
}

function cardHeader(title, action = "") {
  return `<div class="card-header"><h2>${title}</h2>${action}</div>`;
}

function noUsage(message = "No usage data is available for this period.") {
  return `<div class="empty-state">${message}</div>`;
}

function loadUsage(period, force = false) {
  if (!window.AndroidUsage) {
    state.error = "preview";
    updateUsageNotice();
    return;
  }
  if (!state.usageAccess) {
    state.usageAccess = window.AndroidUsage.hasUsageAccess();
    if (!state.usageAccess) {
      state.error = "permission";
      updateUsageNotice();
      return;
    }
  }
  if (!force && (state.data[period] || state.loading[period])) return;
  state.error = "";
  state.loading[period] = true;
  updateUsageNotice();
  window.AndroidUsage.requestUsageStats(period);
}

function updateUsageNotice() {
  const sidebarStatus = document.getElementById("sidebar-permission-status");
  const sidebarDot = document.getElementById("sidebar-permission-dot");
  if (sidebarStatus && sidebarDot) {
    const granted = state.usageAccess && !state.error;
    sidebarStatus.textContent = granted ? "Permission active" : state.error === "permission" ? "Permission needed" : "Android app required";
    sidebarDot.classList.toggle("inactive", !granted);
  }
  const notice = document.getElementById("usage-notice");
  if (!notice) return;
  const title = document.getElementById("usage-notice-title");
  const text = document.getElementById("usage-notice-text");
  const button = document.getElementById("usage-access-button");
  if (state.error === "preview") {
    notice.hidden = false;
    title.textContent = "Android app required";
    text.textContent = "Real usage is available in the Android app. This browser preview does not use sample screen-time values.";
    button.hidden = true;
  } else if (state.error === "permission") {
    notice.hidden = false;
    title.textContent = "Allow Usage Access";
    text.textContent = "Enable ScreenTime under Android Settings → Usage access to read app usage.";
    button.hidden = false;
  } else if (state.error) {
    notice.hidden = false;
    title.textContent = "Could not read usage";
    text.textContent = state.error;
    button.hidden = false;
    button.textContent = "Try again";
  } else {
    notice.hidden = true;
  }
}

function dashboardTemplate() {
  const data = state.data.daily;
  const apps = toApps(data);
  const buckets = data && data.buckets || [];
  const max = Math.max(1, ...buckets.map(bucket => bucket.totalTimeMillis));
  const total = data ? formatDuration(data.totalTimeMillis) : state.loading.daily ? "Loading…" : "—";
  const now = new Date();
  const dateLabel = `Today, ${now.toLocaleDateString(undefined, { day: "numeric", month: "short" })}`;
  const configuredLimits = Object.entries(state.limits);
  return `
    <div class="dashboard-grid">
      <section class="card usage-card">
        ${cardHeader("Daily Screen Time", `<div class="date-control"><strong>${dateLabel}</strong></div>`)}
        <div class="usage-summary">
          <div><div class="label">Total usage today</div><div class="time">${total}</div></div>
        </div>
        <div class="bar-chart">
          ${buckets.length ? buckets.map(bucket => {
            const height = bucket.totalTimeMillis ? Math.max(4, bucket.totalTimeMillis / max * 100) : 0;
            return `<div class="bar-column"><div class="bar-track"><div class="bar" style="height:${height}%"></div></div><span>${bucket.label}</span></div>`;
          }).join("") : noUsage(state.loading.daily ? "Loading today's usage…" : "No usage recorded for these days.")}
        </div>
      </section>

      <section class="card top-apps">
        ${cardHeader("Applications", `<span class="muted">Today</span>`)}
        <div class="app-list">
          ${apps.length ? apps.slice(0, 5).map(app => `
            <div class="app-row">
              ${appIcon(app)}
              <div><strong>${app.name}</strong><div class="app-meta">${app.packageName}</div></div>
              <div class="app-time">${app.time}</div>
            </div>`).join("") : noUsage(state.loading.daily ? "Reading apps…" : "No app usage to show.")}
        </div>
      </section>

      <section class="card limits-card">
        ${cardHeader("App Limits", `<button class="button" id="dashboard-add-limit">Manage limits</button>`)}
        <div class="limit-list">
          ${configuredLimits.length ? configuredLimits.map(([packageName, limit]) => {
            const app = apps.find(item => item.packageName === packageName);
            const used = app ? app.totalTimeMillis : 0;
            const limitMillis = limit.minutes * 60000;
            const over = used > limitMillis;
            const percent = limitMillis ? Math.min(100, used / limitMillis * 100) : 0;
            return `<div class="limit-row">${appIcon({ ...limit, short: limit.name.slice(0, 2) })}
              <strong>${limit.name}</strong>
              <div class="limit-bar ${over ? "over" : ""}"><div style="width:${percent}%"></div></div>
              <div class="limit-status ${over ? "over" : ""}">${over ? "Exceeded" : "On track"}</div>
            </div>`;
          }).join("") : noUsage("No limits set. Use Manage limits to configure one.")}
        </div>
      </section>

      <section class="card breakdown-card">
        ${cardHeader("Usage Breakdown", `<span class="muted">Today</span>`)}
        <div class="breakdown-body">
          <div class="donut" style="${donutStyle(apps)}"><div class="donut-center"><strong>${total}</strong><span>TOTAL</span></div></div>
          <div class="legend">
            ${apps.length ? apps.slice(0, 5).map((app, index) => `
              <div class="legend-row"><i class="legend-dot" style="background:${chartColors[index % chartColors.length]}"></i><span>${app.name}</span><strong>${data.totalTimeMillis ? Math.round(app.totalTimeMillis / data.totalTimeMillis * 100) : 0}%</strong></div>`).join("") : noUsage("Usage breakdown appears when data is available.")}
          </div>
        </div>
      </section>
    </div>`;
}

const chartColors = ["var(--blue)", "#77b89c", "#e2b663", "#9a91cc", "#dfe4e7"];

function donutStyle(apps) {
  if (!apps.length) return "background:#e8ecef";
  const total = apps.reduce((sum, app) => sum + app.totalTimeMillis, 0);
  if (!total) return "background:#e8ecef";
  let start = 0;
  const segments = apps.slice(0, 5).map((app, index) => {
    const end = start + app.totalTimeMillis / total * 100;
    const section = `${chartColors[index % chartColors.length]} ${start} ${end}`;
    start = end;
    return section;
  });
  return `background:conic-gradient(${segments.join(",")})`;
}

function reportsTemplate() {
  const data = state.data[state.reportPeriod];
  const apps = toApps(data);
  const buckets = data && data.buckets || [];
  const max = Math.max(1, ...buckets.map(bucket => bucket.totalTimeMillis));
  const points = buckets.map((bucket, index) => {
    const x = buckets.length < 2 ? 165 : index * 330 / (buckets.length - 1);
    const y = 180 - bucket.totalTimeMillis / max * 165;
    return `${x},${y}`;
  }).join(" ");
  const labels = buckets.map(bucket => bucket.label);
  return `
    <div class="report-grid">
      <section class="card">
        ${cardHeader("Screen Time Trend", `<div class="period-tabs">${[["daily","Daily"],["monthly","Monthly"],["yearly","Yearly"]].map(([value,label]) => `<button class="${state.reportPeriod === value ? "active" : ""}" data-period="${value}">${label}</button>`).join("")}</div>`)}
        <div class="report-chart">
          <div class="line-chart">
            <div class="y-labels"><span>Max</span><span></span><span></span><span></span><span>0</span></div>
            <div class="chart-grid"><i></i><i></i><i></i><i></i><i></i></div>
            ${points ? `<svg class="line-svg" viewBox="0 0 330 190" preserveAspectRatio="none"><polyline points="${points}"/></svg>` : ""}
            <div class="chart-labels">${labels.length ? labels.map(label => `<span>${label}</span>`).join("") : "<span>No data</span>"}</div>
          </div>
        </div>
      </section>
      <section class="card breakdown-card">
        ${cardHeader("Usage Summary", `<span class="muted">${state.reportPeriod}</span>`)}
        <div class="report-total">${data ? formatDuration(data.totalTimeMillis) : "—"}<span>Total screen time</span></div>
      </section>
    </div>
    <section class="card table-card" style="margin-top:18px">
      ${cardHeader("Application Usage", `<span class="muted">${state.reportPeriod} view</span>`)}
      <table class="data-table"><thead><tr><th>Application</th><th>Usage</th><th>Daily limit</th><th>Status</th></tr></thead><tbody>
        ${apps.length ? apps.map(app => {
          const limit = state.limits[app.packageName];
          const exceeded = limit && app.totalTimeMillis > limit.minutes * 60000;
          return `<tr><td><div class="app-cell">${appIcon(app)}<strong>${app.name}</strong></div></td><td>${app.time}</td><td>${limit ? formatDuration(limit.minutes * 60000) : "Not set"}</td><td>${limit ? `<span class="status-pill ${exceeded ? "red" : "green"}">${exceeded ? "Exceeded" : "Within limit"}</span>` : "—"}</td></tr>`;
        }).join("") : `<tr><td colspan="4">${noUsage(state.loading[state.reportPeriod] ? "Loading usage…" : "No usage data available for this period.")}</td></tr>`}
      </tbody></table>
    </section>`;
}

function historyTemplate() {
  const apps = toApps(state.data.daily);
  return `
    <section class="card table-card">
      ${cardHeader("Today's App Usage", `<span class="muted">System-reported totals</span>`)}
      <div class="history-note">Android provides aggregated usage statistics. Exact per-session start and end times are not available from this report.</div>
      <table class="data-table"><thead><tr><th>Application</th><th>Package</th><th>Total usage</th></tr></thead><tbody>
        ${apps.length ? apps.map(app => `<tr><td><div class="app-cell">${appIcon(app)}<strong>${app.name}</strong></div></td><td>${app.packageName}</td><td>${app.time}</td></tr>`).join("") : `<tr><td colspan="3">${noUsage(state.loading.daily ? "Loading usage…" : "No usage data available today.")}</td></tr>`}
      </tbody></table>
    </section>`;
}

function limitsTemplate() {
  const apps = toApps(state.data.daily);
  const existing = Object.entries(state.limits);
  return `
    <div class="history-toolbar">
      <div><strong style="font-size:13px">Daily limits</strong><br><span style="color:var(--muted);font-size:11px">Limits are saved on this device. Android resets usage at local midnight.</span></div>
      <button class="button primary" id="add-limit" ${apps.length ? "" : "disabled"}>+ Add limit</button>
    </div>
    <div class="limits-grid">
      ${existing.length ? existing.map(([packageName, limit]) => `
        <section class="card limit-config-card">
          ${appIcon({ name: limit.name, short: limit.name.slice(0,2) })}
          <div><strong>${limit.name}</strong><span>Daily limit · ${formatDuration(limit.minutes * 60000)}</span></div>
          <button class="edit-limit" data-package="${packageName}" aria-label="Edit ${limit.name} limit">···</button>
        </section>`).join("") : `<section class="card">${noUsage(apps.length ? "No limits configured yet." : "Usage Access is needed to choose apps from this device.")}</section>`}
    </div>`;
}

function settingsTemplate() {
  return `
    <div class="settings-grid">
      <section class="card settings-section">
        ${cardHeader("Permissions")}
        <div class="setting-row"><div><strong>Usage Access</strong><span>Required to read app usage</span></div><span class="permission-value">${state.usageAccess ? "Allowed" : "Not allowed"}</span></div>
        <div class="setting-row"><div><strong>Data source</strong><span>Android UsageStatsManager</span></div><span>On device</span></div>
      </section>
      <section class="card settings-section">
        ${cardHeader("Privacy")}
        <div class="setting-row"><div><strong>Local-only usage data</strong><span>Usage is read from Android and not sent to a server</span></div><span>On</span></div>
        <div class="setting-row"><div><strong>App limits</strong><span>Stored in this app on your device</span></div><span>${Object.keys(state.limits).length} set</span></div>
      </section>
    </div>`;
}

function render() {
  const root = document.getElementById("page-root");
  const titles = { dashboard: "Dashboard", reports: "Reports", history: "Usage History", limits: "App Limits", settings: "Settings" };
  document.getElementById("page-title").textContent = titles[state.page];
  document.querySelectorAll(".nav-item").forEach(item => item.classList.toggle("active", item.dataset.page === state.page));
  root.innerHTML = {
    dashboard: dashboardTemplate,
    reports: reportsTemplate,
    history: historyTemplate,
    limits: limitsTemplate,
    settings: settingsTemplate
  }[state.page]();
  bindPageEvents();
  updateUsageNotice();
  loadUsage(state.page === "reports" ? state.reportPeriod : "daily");
}

function openLimitModal(packageName) {
  const apps = toApps(state.data.daily);
  const select = document.getElementById("limit-app");
  select.innerHTML = apps.map(app => `<option value="${app.packageName}">${app.name}</option>`).join("");
  if (packageName) select.value = packageName;
  const existing = state.limits[select.value];
  const minutes = existing ? existing.minutes : 60;
  document.getElementById("limit-hours").value = Math.floor(minutes / 60);
  document.getElementById("limit-minutes").value = minutes % 60;
  const modal = document.getElementById("limit-modal");
  modal.classList.add("open");
  modal.setAttribute("aria-hidden", "false");
}

function closeLimitModal() {
  const modal = document.getElementById("limit-modal");
  modal.classList.remove("open");
  modal.setAttribute("aria-hidden", "true");
}

function bindPageEvents() {
  document.querySelectorAll("[data-period]").forEach(button => button.addEventListener("click", () => {
    state.reportPeriod = button.dataset.period;
    render();
  }));
  const addLimit = document.getElementById("add-limit");
  if (addLimit) addLimit.addEventListener("click", () => openLimitModal());
  const dashboardAdd = document.getElementById("dashboard-add-limit");
  if (dashboardAdd) dashboardAdd.addEventListener("click", () => { state.page = "limits"; render(); });
  document.querySelectorAll(".edit-limit").forEach(button => button.addEventListener("click", () => openLimitModal(button.dataset.package)));
}

document.querySelectorAll(".nav-item").forEach(item => item.addEventListener("click", () => {
  state.page = item.dataset.page;
  render();
}));

document.querySelectorAll(".close-modal").forEach(button => button.addEventListener("click", closeLimitModal));
document.getElementById("limit-modal").addEventListener("click", event => {
  if (event.target.id === "limit-modal") closeLimitModal();
});
document.getElementById("limit-form").addEventListener("submit", event => {
  event.preventDefault();
  const packageName = document.getElementById("limit-app").value;
  if (!packageName) return;
  const app = toApps(state.data.daily).find(item => item.packageName === packageName);
  const minutes = Number(document.getElementById("limit-hours").value) * 60
    + Number(document.getElementById("limit-minutes").value);
  if (!app || minutes < 1) return;
  state.limits[packageName] = { name: app.name, minutes };
  localStorage.setItem("screenTimeLimits", JSON.stringify(state.limits));
  closeLimitModal();
  render();
});

document.getElementById("usage-access-button").addEventListener("click", () => {
  if (window.AndroidUsage && state.error === "permission") window.AndroidUsage.openUsageAccessSettings();
  else loadUsage(state.page === "reports" ? state.reportPeriod : "daily", true);
});

window.ScreenTime = {
  onUsageStats(raw) {
    let result;
    try {
      result = JSON.parse(raw);
    } catch (error) {
      state.error = "The Android app returned invalid usage data.";
      updateUsageNotice();
      return;
    }
    state.loading[result.period || "daily"] = false;
    if (!result.ok) {
      state.error = result.error === "permission" ? "permission" : result.error;
      state.usageAccess = result.error !== "permission";
      updateUsageNotice();
      return;
    }
    state.usageAccess = true;
    state.error = "";
    state.data[result.period] = result;
    render();
  },
  onResume() {
    state.usageAccess = window.AndroidUsage.hasUsageAccess();
    if (!state.usageAccess) {
      state.error = "permission";
      state.data = {};
      render();
    } else {
      state.error = "";
      loadUsage(state.page === "reports" ? state.reportPeriod : "daily", true);
    }
  }
};

render();
