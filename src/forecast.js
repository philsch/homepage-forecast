// Turns the settings and Open-Meteo's forecast into what the page shows: the
// request URL, the summary, the 24-hour chart and the seven day rows.

// Per unit system: Open-Meteo's units, the units shown, when an hour counts
// as wet, and the rain that fills the chart's bar height (unless an hour is
// wetter). Precipitation amounts are rounded to `digits` decimals.
export const UNITS = {
  metric: { temperature_unit: "celsius", precipitation_unit: "mm",
            temp: "°C", precip: "mm", wet: 0.1, full: 1, digits: 0 },
  imperial: { temperature_unit: "fahrenheit", precipitation_unit: "inch",
              temp: "°F", precip: "in", wet: 0.1 / 25.4, full: 1 / 25.4, digits: 1 },
};

/**
 * Reads the settings from a URL fragment.
 * @param {string} hash The fragment, as location.hash gives it: "#…" or "".
 * @returns {{lat: number, lon: number, unit: object} | {error: string}}
 *   The settings, or an error message for the page to show instead.
 */
export function parseSettings(hash) {
  const params = new URLSearchParams(hash.slice(1));
  const lat = Number(params.get("lat")), lon = Number(params.get("lon"));
  const units = params.get("units") || "metric";
  if (!params.get("lat") || !params.get("lon") || !(Math.abs(lat) <= 90) || !(Math.abs(lon) <= 180)) {
    return { error: "Add your location to the URL: …/#lat=52.52&lon=13.405" };
  }
  if (!Object.hasOwn(UNITS, units)) return { error: "units must be metric or imperial" };
  return { lat, lon, unit: UNITS[units] };
}

/**
 * The Open-Meteo request for a location: the next 24 hours and 7 days, in the
 * location's time zone.
 * @param {{lat: number, lon: number, unit: object}} settings From parseSettings().
 * @returns {string} The request URL.
 */
export function forecastUrl({ lat, lon, unit }) {
  return "https://api.open-meteo.com/v1/forecast?" + new URLSearchParams({
    latitude: lat, longitude: lon, timezone: "auto", // the location's time zone
    temperature_unit: unit.temperature_unit, precipitation_unit: unit.precipitation_unit,
    hourly: "temperature_2m,precipitation,snowfall,weather_code,is_day",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max",
    forecast_days: 7, forecast_hours: 24,
  });
}

// Weather icons (stroke SVG), picked by WMO weather code.
const CLOUD = '<path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6.1 11.1 3.5 3.5 0 0 0 7 18z"/>';
const SMALL_CLOUD = '<path d="M7 14h10a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 7.6 8.1 3 3 0 0 0 7 14z"/>';
const LOW_CLOUD = '<path d="M9 19h8a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 9.4 13 3 3 0 0 0 9 19z"/>'; // below the sun or moon
const ICONS = {
  sun: ["#fbbf24", '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'],
  partly: ["#cbd5e1", '<g stroke="#fbbf24"><circle cx="8" cy="8" r="2.6"/><path d="M8 3.5v1.2M3.5 8h1.2M4.8 4.8l.9.9M11.2 4.8l-.9.9"/></g>' + LOW_CLOUD],
  moon: ["#e2e8f0", '<path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.5 6.5 0 0 0 10 10z"/>'],
  partlyNight: ["#cbd5e1", '<path stroke="#e2e8f0" d="M11.5 7.2A3.4 3.4 0 1 1 7.3 3a2.7 2.7 0 0 0 4.2 4.2z"/>' + LOW_CLOUD],
  cloud: ["#cbd5e1", CLOUD],
  fog: ["#cbd5e1", '<path d="M4 9h16M4 13h16M6 17h12"/>'],
  rain: ["#7dd3fc", SMALL_CLOUD + '<path d="M9 17l-1 3M13 17l-1 3M17 17l-1 3"/>'],
  snow: ["#e2e8f0", SMALL_CLOUD + '<path d="M9 17.5v.1M12.5 20v.1M16 17.5v.1" stroke-width="2.6"/>'],
  storm: ["#fbbf24", SMALL_CLOUD + '<path d="M13 15l-3 4h4l-3 4"/>'],
};
const CODES = [ // [highest code, icon, description]
  [1, "sun", "Clear"], [2, "partly", "Partly cloudy"], [3, "cloud", "Overcast"],
  [48, "fog", "Fog"], [67, "rain", "Rain"], [77, "snow", "Snow"],
  [82, "rain", "Rain showers"], [86, "snow", "Snow showers"], [99, "storm", "Thunderstorm"],
];

/**
 * The icon for some weather by day or by night. At night the moon takes the
 * sun's place; any other weather looks the same as by day.
 * @param {string} name The day icon's name in ICONS.
 * @param {boolean} night Whether it is night.
 * @returns {string} The name in ICONS of the icon to show.
 */
function dayOrNightIcon(name, night) {
  if (!night) return name;
  return { sun: "moon", partly: "partlyNight" }[name] || name;
}

/**
 * The icon for a WMO weather code. Unknown codes show as overcast.
 * @param {number} code The WMO weather code.
 * @param {number} [size] Width and height in px.
 * @param {boolean} [night] Show a moon instead of the sun.
 * @returns {string} The icon's SVG, labelled with the weather's description.
 */
export function icon(code, size = 18, night = false) {
  const [, name, text] = CODES.find(([max]) => code <= max) || CODES[2];
  const [color, shapes] = ICONS[dayOrNightIcon(name, night)];
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}"
    stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${text}"><title>${text}</title>${shapes}</svg>`;
}

/**
 * The icon for the worst weather in the next 24 hours. WMO weather codes grow
 * with severity, so that is the highest code.
 * @param {object} h Open-Meteo's hourly forecast.
 * @returns {string} The icon's SVG, 22 px.
 */
export function worstWeatherIcon(h) {
  return icon(Math.max(...h.weather_code), 22);
}

/** The hour of an Open-Meteo time: "2026-12-09T15:00" → "15". */
const hour = (time) => time.slice(11, 13);
/** A temperature, rounded and without unit: 2.6 → "3°". */
const deg = (t) => `${Math.round(t)}°`;

/**
 * Rain or snow in the next 24 hours.
 * @param {object} h Open-Meteo's hourly forecast.
 * @param {object} unit The unit system, from UNITS.
 * @returns {{wet: number[], kind: string, amount: string}} The indexes of the
 *   wet hours, what falls ("rain", "snow" or "rain/snow") and how much.
 */
export function precipitation(h, unit) {
  const wet = h.precipitation.map((p, i) => (p >= unit.wet ? i : -1)).filter((i) => i >= 0);
  const snowy = wet.filter((i) => h.snowfall[i] > 0).length;
  const kind = !snowy ? "rain" : snowy === wet.length ? "snow" : "rain/snow";
  const total = h.precipitation.reduce((a, b) => a + b, 0);
  const smallest = 10 ** -unit.digits; // 1 mm or 0.1 in
  const amount = total < smallest ? `&lt;${smallest} ${unit.precip}` : `${total.toFixed(unit.digits)} ${unit.precip}`;
  return { wet, kind, amount };
}

/**
 * The summary box: when the first spell of rain or snow starts and ends, when
 * the next one starts, and today's low and high. How much falls is in the
 * chart's legend instead.
 * @param {object} h Open-Meteo's hourly forecast.
 * @param {object} d Open-Meteo's daily forecast.
 * @param {{wet: number[], kind: string}} precip From precipitation().
 * @returns {string} The box's HTML.
 */
export function summary(h, d, { wet, kind }) {
  const today = `<span class="muted">Today ${deg(d.temperature_2m_min[0])} / ${deg(d.temperature_2m_max[0])}</span>`;
  if (!wet.length) return `<strong>Dry for the next 24 hours</strong><br>${today}`;
  const first = wet[0];
  let end = first; // the first spell's last wet hour
  while (wet.includes(end + 1)) end++;
  const next = wet.find((i) => i > end);
  const from = first === 0 ? "" : ` from ${hour(h.time[first])}:00`;
  const until = end + 1 < h.time.length ? ` until ${hour(h.time[end + 1])}:00` : "";
  const again = next === undefined ? "" : `, again from ${hour(h.time[next])}:00`;
  return `<strong>${kind[0].toUpperCase()}${kind.slice(1)}${from}${until}${again}</strong><br>${today}`;
}

/**
 * The 24-hour chart, its legend and its time labels. Each hour is a slot of
 * the 240-wide chart; line points, bars and time labels sit at its centre.
 * Every third hour gets a label: that hour's weather icon (a moon at night),
 * temperature and time.
 * @param {object} h Open-Meteo's hourly forecast.
 * @param {{wet: number[], kind: string, amount: string}} precip From precipitation().
 * @param {object} unit The unit system, from UNITS.
 * @returns {{legend: string, line: string, area: string, bars: string, ticks: string}}
 *   The legend's and the time labels' HTML, and the SVG path data of the
 *   temperature line, the area below it and the rain bars.
 */
export function chart(h, { wet, kind, amount }, unit) {
  const n = h.time.length, slot = 240 / n, x = (i) => ((i + 0.5) * slot).toFixed(1);
  const tMin = Math.min(...h.temperature_2m), tMax = Math.max(...h.temperature_2m);
  // Doubles as the chart's legend: a swatch of the line and of the bars.
  // The only place that names the unit; ticks and days show just "°".
  const legend =
    `<span class="key"><i class="line"></i>${Math.round(tMin)} to ${Math.round(tMax)} ${unit.temp}</span> · ` +
    `<span class="key rain"><i class="bar"></i>${wet.length ? `${amount} ${kind}` : "dry"}</span>`;
  const y = (t) => (6 + (tMax + 1 - t) / (tMax - tMin + 2) * 48).toFixed(1);
  const line = "M" + h.temperature_2m.map((t, i) => `${x(i)} ${y(t)}`).join(" L");
  const area = `${line} L${x(n - 1)} 60 L${x(0)} 60 Z`;
  const scale = 24 / Math.max(unit.full, ...h.precipitation); // full or the wettest hour = 24 px
  const width = slot * 0.7;
  const bars = h.precipitation.map((p, i) => {
    const height = (p * scale).toFixed(1);
    return p >= unit.wet ? `M${(x(i) - width / 2).toFixed(1)} 60 v-${height} h${width.toFixed(1)} v${height} Z` : "";
  }).join(" ");
  const ticks = h.time
    .map((t, i) => (i % 3 ? "" : `<div style="left:${((i + 0.5) / n * 100).toFixed(1)}%">${icon(h.weather_code[i], 16, !h.is_day[i])}` +
      `<strong>${deg(h.temperature_2m[i])}</strong><div class="muted">${hour(t)}</div></div>`))
    .join("");
  return { legend, line, area, bars, ticks };
}

/**
 * The seven day rows: weekday, weather icon, chance of rain (from 30 %), low
 * and high, and a bar for the day's range. The bars share one scale, from the
 * week's lowest low to its highest high.
 * @param {object} d Open-Meteo's daily forecast.
 * @returns {string} The rows' HTML.
 */
export function days(d) {
  const lo = Math.min(...d.temperature_2m_min), hi = Math.max(...d.temperature_2m_max);
  const pct = (t) => ((t - lo) / (hi - lo || 1) * 100).toFixed(1);
  return d.time.map((date, i) => {
    const name = i === 0 ? "Today" : new Date(`${date}T12:00`).toLocaleDateString("en-GB", { weekday: "short" });
    const min = d.temperature_2m_min[i], max = d.temperature_2m_max[i];
    const pop = d.precipitation_probability_max[i];
    return `<div class="day"><span>${name}</span>${icon(d.weather_code[i])}
      <span class="num rain">${pop >= 30 ? Math.round(pop) + "%" : ""}</span>
      <span class="num muted">${deg(min)}</span>
      <span class="range"><span style="left:${pct(min)}%;width:${pct(max) - pct(min)}%"></span></span>
      <strong>${deg(max)}</strong></div>`;
  }).join("");
}
