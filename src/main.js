// Runs the page: reads the settings, fetches the forecast and puts what
// forecast.js computes from it on the page.
import { chart, days, forecastUrl, icon, parseSettings, precipitation, summary } from "./forecast.js";

// The 24-hour window starts at the current hour, so refresh twice an hour.
const REFRESH_MINUTES = 30;

const SETTINGS = parseSettings(location.hash);

let updatedAt = 0; // when the last update succeeded, in ms since 1970

/**
 * Fetches the forecast and redraws the page. On failure the last forecast
 * stays on screen and the footer says that the update failed.
 */
async function update() {
  const status = document.getElementById("status");
  try {
    const response = await fetch(forecastUrl(SETTINGS), { signal: AbortSignal.timeout(15_000) }); // a stalled request counts as failed
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const h = data.hourly, d = data.daily, precip = precipitation(h, SETTINGS.unit);
    // Icon of the worst weather to come: WMO codes grow with severity.
    document.getElementById("now-icon").innerHTML = icon(Math.max(...h.weather_code), 22);
    document.getElementById("summary").className = "";
    document.getElementById("summary").innerHTML = summary(h, d, precip);
    const c = chart(h, precip, SETTINGS.unit);
    document.getElementById("legend").innerHTML = c.legend;
    document.getElementById("temp-line").setAttribute("d", c.line);
    document.getElementById("temp-area").setAttribute("d", c.area);
    document.getElementById("rain-bars").setAttribute("d", c.bars);
    document.getElementById("ticks").innerHTML = c.ticks;
    document.getElementById("days").innerHTML = days(d);
    updatedAt = Date.now();
    // In the location's time zone, like the chart's hours.
    status.textContent = "updated " + new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit", minute: "2-digit", timeZone: data.timezone });
  } catch (error) {
    // Keep the last forecast on screen; only say that it is not fresh.
    status.textContent = `update failed (${error.name === "TimeoutError" ? "timed out" : error.message})`;
  }
}

if (SETTINGS.error) {
  document.getElementById("summary").textContent = SETTINGS.error;
} else {
  update();
  // Compare the wall clock every minute instead of waiting on a 30-minute
  // timer: a timer can stand still while the computer sleeps, which left the
  // old forecast up after waking. Failed updates are retried every minute.
  setInterval(() => {
    if (Date.now() - updatedAt >= REFRESH_MINUTES * 60 * 1000) update();
  }, 60 * 1000);
}
