const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const threeDecimal = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });

async function loadData() {
  const response = await fetch("feeds/Lolwe Dashboard.json");
  if (response.ok) return response.json();
  const fallback = await fetch("data/dashboard-data.json");
  return fallback.json();
}

function formatValue(value, suffix = "") {
  if (value === null || value === undefined) return "n/a";
  return `${oneDecimal.format(value)}${suffix}`;
}

function renderKpis(data) {
  const may = data.may_summary;
  const cards = [
    ["May consumption", formatValue(may.total_monthly_consumption_kwh, " kWh"), "Target: 15,000 kWh"],
    ["Revenue", `$${money.format(may.revenue_column_h_usd)}`, "Column H tracker value"],
    ["Active customers", money.format(may.active_customers), "Customer meters with readings"],
    ["ARPU", `$${threeDecimal.format(may.arpu_usd_per_active_customer)}`, "Revenue / active customer"],
    ["Uptime", `${oneDecimal.format(may.uptime_percentage)}%`, "Heartbeat-gap estimate"],
  ];
  document.getElementById("kpiGrid").innerHTML = cards
    .map(([label, value, note]) => `<article class="kpi"><label>${label}</label><strong>${value}</strong><span>${note}</span></article>`)
    .join("");
}

function drawAxes(ctx, width, height, pad) {
  ctx.strokeStyle = "#d9e0e6";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top);
  ctx.lineTo(pad.left, height - pad.bottom);
  ctx.lineTo(width - pad.right, height - pad.bottom);
  ctx.stroke();
}

function drawMonthlyChart(data) {
  const canvas = document.getElementById("monthlyChart");
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(700, Math.floor(rect.width * devicePixelRatio));
  canvas.height = Math.floor(300 * devicePixelRatio);
  const ctx = canvas.getContext("2d");
  ctx.scale(devicePixelRatio, devicePixelRatio);
  const width = canvas.width / devicePixelRatio;
  const height = canvas.height / devicePixelRatio;
  const pad = { left: 48, right: 18, top: 18, bottom: 46 };
  ctx.clearRect(0, 0, width, height);
  drawAxes(ctx, width, height, pad);

  const months = data.monthly;
  const maxRevenue = Math.max(...months.map((d) => d.revenue_usd || 0));
  const maxConsumption = Math.max(...months.map((d) => d.consumption_kwh || 0));
  const maxValue = Math.max(maxRevenue, maxConsumption);
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const groupW = plotW / months.length;
  const barW = Math.min(26, groupW / 4);

  months.forEach((d, i) => {
    const x = pad.left + i * groupW + groupW / 2;
    const revH = ((d.revenue_usd || 0) / maxValue) * plotH;
    ctx.fillStyle = "#0f8f8c";
    ctx.fillRect(x - barW - 2, height - pad.bottom - revH, barW, revH);

    if (d.consumption_kwh !== null) {
      const conH = (d.consumption_kwh / maxValue) * plotH;
      ctx.fillStyle = "#d7972a";
      ctx.fillRect(x + 2, height - pad.bottom - conH, barW, conH);
    }

    ctx.fillStyle = "#66737f";
    ctx.font = "12px Segoe UI, Arial";
    ctx.textAlign = "center";
    ctx.fillText(d.month.replace(" 2026", ""), x, height - 18);
  });

  ctx.textAlign = "left";
  ctx.fillStyle = "#0f8f8c";
  ctx.fillRect(pad.left, 8, 10, 10);
  ctx.fillStyle = "#16212b";
  ctx.fillText("Revenue USD", pad.left + 16, 17);
  ctx.fillStyle = "#d7972a";
  ctx.fillRect(pad.left + 118, 8, 10, 10);
  ctx.fillStyle = "#16212b";
  ctx.fillText("Consumption kWh", pad.left + 134, 17);
}

function drawWeeklyChart(data) {
  const canvas = document.getElementById("weeklyChart");
  const rect = canvas.getBoundingClientRect();
  canvas.width = Math.max(420, Math.floor(rect.width * devicePixelRatio));
  canvas.height = Math.floor(300 * devicePixelRatio);
  const ctx = canvas.getContext("2d");
  ctx.scale(devicePixelRatio, devicePixelRatio);
  const width = canvas.width / devicePixelRatio;
  const height = canvas.height / devicePixelRatio;
  const pad = { left: 44, right: 16, top: 18, bottom: 54 };
  ctx.clearRect(0, 0, width, height);
  drawAxes(ctx, width, height, pad);

  const rows = data.may_summary.weekly;
  const maxValue = Math.max(...rows.map((d) => d.weekly_consumption_kwh));
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const barW = Math.min(44, plotW / rows.length - 18);

  rows.forEach((d, i) => {
    const x = pad.left + (i + 0.5) * (plotW / rows.length);
    const h = (d.weekly_consumption_kwh / maxValue) * plotH;
    ctx.fillStyle = "#2f69c6";
    ctx.fillRect(x - barW / 2, height - pad.bottom - h, barW, h);
    ctx.fillStyle = "#66737f";
    ctx.font = "12px Segoe UI, Arial";
    ctx.textAlign = "center";
    ctx.fillText(`W${d.week_number}`, x, height - 26);
    ctx.fillText(oneDecimal.format(d.weekly_consumption_kwh), x, height - pad.bottom - h - 6);
  });
}

function renderTargets(data) {
  const may = data.may_summary;
  const targets = data.planned_targets;
  const rows = [
    ["Consumption", may.total_monthly_consumption_kwh, targets.monthly_consumption_kwh, "kWh"],
    ["Revenue", may.revenue_column_h_usd, targets.monthly_revenue_usd, "USD"],
    ["Uptime", may.uptime_percentage, targets.uptime_percentage, "%"],
    ["Active customers", may.active_customers, targets.active_customers, ""],
    ["ARPU", may.arpu_usd_per_active_customer, targets.arpu_usd, "USD"],
  ];
  document.getElementById("targetList").innerHTML = rows
    .map(([label, actual, target, unit]) => {
      const pct = Math.min(100, (actual / target) * 100);
      const color = pct >= 90 ? "#1f9d72" : pct >= 70 ? "#d7972a" : "#c94d45";
      const display = unit === "USD" ? `$${oneDecimal.format(actual)} / $${oneDecimal.format(target)}` : `${oneDecimal.format(actual)}${unit ? ` ${unit}` : ""} / ${oneDecimal.format(target)}${unit ? ` ${unit}` : ""}`;
      return `<div class="target-row"><div class="target-label"><span>${label}</span><strong>${display}</strong></div><div class="bar"><div style="width:${pct}%;background:${color}"></div></div></div>`;
    })
    .join("");
}

function renderSites(data) {
  const rows = [...data.may_summary.sites].sort((a, b) => b.monthly_consumption_kwh - a.monthly_consumption_kwh);
  document.querySelector("#siteTable tbody").innerHTML = rows
    .map((d) => `<tr><td>${d.site}</td><td>${oneDecimal.format(d.monthly_consumption_kwh)}</td><td>${money.format(d.active_customers)}</td><td>${oneDecimal.format(d.consumption_per_active_customer_kwh)}</td></tr>`)
    .join("");
}

function renderReliability(data) {
  const may = data.may_summary;
  const deg = Math.max(0, Math.min(360, (may.uptime_percentage / 100) * 360));
  const gauge = document.getElementById("uptimeGauge");
  gauge.style.background = `conic-gradient(#1f9d72 0deg, #1f9d72 ${deg}deg, #e8edf1 ${deg}deg)`;
  gauge.querySelector("span").textContent = `${oneDecimal.format(may.uptime_percentage)}%`;
  document.getElementById("saidiValue").textContent = threeDecimal.format(may.saidi_hours_per_active_customer);
  document.getElementById("saifiValue").textContent = threeDecimal.format(may.saifi_interruptions_per_active_customer);
}

function renderNotes(data) {
  document.getElementById("sourceNotes").innerHTML = data.source_notes.map((note) => `<li>${note}</li>`).join("");
}

loadData().then((data) => {
  renderKpis(data);
  renderTargets(data);
  renderSites(data);
  renderReliability(data);
  renderNotes(data);
  drawMonthlyChart(data);
  drawWeeklyChart(data);
  addEventListener("resize", () => {
    drawMonthlyChart(data);
    drawWeeklyChart(data);
  });
});
