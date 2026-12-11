import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { UNITS, chart, days, forecastUrl, icon, parseSettings, precipitation, summary, worstWeatherIcon } from "../src/forecast.js";

const { metric, imperial } = UNITS;

/**
 * An hourly forecast like Open-Meteo's, starting 2026-12-09 at 15:00.
 * @param {number[]} precip Precipitation per hour; its length sets the hours.
 * @param {object} [extra] Fields to replace, such as snowfall or temperature_2m.
 * @returns {object} The hourly forecast.
 */
function hourly(precip, extra = {}) {
  const start = Date.UTC(2026, 11, 9, 15);
  return {
    time: precip.map((_, i) => new Date(start + i * 3600_000).toISOString().slice(0, 16)),
    temperature_2m: precip.map((_, i) => i),
    precipitation: precip,
    snowfall: precip.map(() => 0),
    weather_code: precip.map(() => 3),
    is_day: precip.map((_, i) => Number(i < 2 || i > 16)), // 15:00 and 16:00, then 8:00 on
    ...extra,
  };
}

/**
 * A daily forecast like Open-Meteo's, starting 2026-12-09, a Wednesday.
 * @param {object} [extra] Fields to replace.
 * @returns {object} The daily forecast for seven days.
 */
function daily(extra = {}) {
  return {
    time: ["2026-12-09", "2026-12-10", "2026-12-11", "2026-12-12", "2026-12-13", "2026-12-14", "2026-12-15"],
    weather_code: [0, 2, 3, 45, 61, 71, 95],
    temperature_2m_min: [-2, -1, 0, 1, 2, 3, 4],
    temperature_2m_max: [5, 6, 7, 8, 9, 10, 11],
    precipitation_probability_max: [0, 29, 30, 50, 80, 100, 10],
    ...extra,
  };
}

/** Twenty-four dry hours with the given wet ones. */
const wetAt = (hours, amount = 1) => Array.from({ length: 24 }, (_, i) => (hours.includes(i) ? amount : 0));

describe("parseSettings", () => {
  it("reads location and units", () => {
    assert.deepEqual(parseSettings("#lat=52.52&lon=13.405"), { lat: 52.52, lon: 13.405, unit: metric });
    assert.deepEqual(parseSettings("#lat=-33.9&lon=-151.2&units=imperial"), { lat: -33.9, lon: -151.2, unit: imperial });
  });

  it("accepts 0 and the poles", () => {
    assert.deepEqual(parseSettings("#lat=0&lon=0"), { lat: 0, lon: 0, unit: metric });
    assert.equal(parseSettings("#lat=-90&lon=180").lat, -90);
  });

  it("asks for a location when it is missing or invalid", () => {
    for (const hash of ["", "#", "#lat=52.52", "#lon=13.4", "#lat=&lon=1", "#lat=91&lon=0", "#lat=0&lon=-181", "#lat=north&lon=1"]) {
      assert.match(parseSettings(hash).error, /Add your location/, hash);
    }
  });

  it("rejects unknown units", () => {
    assert.equal(parseSettings("#lat=1&lon=2&units=kelvin").error, "units must be metric or imperial");
    assert.ok(parseSettings("#lat=1&lon=2&units=toString").error);
  });
});

describe("forecastUrl", () => {
  it("asks Open-Meteo for the location in the chosen units", () => {
    const url = new URL(forecastUrl(parseSettings("#lat=52.52&lon=13.405&units=imperial")));
    assert.equal(url.origin + url.pathname, "https://api.open-meteo.com/v1/forecast");
    assert.equal(url.searchParams.get("latitude"), "52.52");
    assert.equal(url.searchParams.get("longitude"), "13.405");
    assert.equal(url.searchParams.get("temperature_unit"), "fahrenheit");
    assert.equal(url.searchParams.get("precipitation_unit"), "inch");
    assert.equal(url.searchParams.get("forecast_hours"), "24");
    assert.match(url.searchParams.get("hourly"), /\bis_day\b/);
  });
});

describe("icon", () => {
  it("labels the icon with the weather", () => {
    assert.match(icon(0), /aria-label="Clear"/);
    assert.match(icon(2), /aria-label="Partly cloudy"/);
    assert.match(icon(61), /aria-label="Rain"/);
    assert.match(icon(85), /aria-label="Snow showers"/);
    assert.match(icon(99), /aria-label="Thunderstorm"/);
  });

  it("shows a moon at night instead of the sun", () => {
    assert.notEqual(icon(0, 18, true), icon(0));
    assert.notEqual(icon(2, 18, true), icon(2));
    assert.match(icon(0, 18, true), /aria-label="Clear"/);
    assert.equal(icon(61, 18, true), icon(61));
  });

  it("shows unknown codes as overcast", () => {
    assert.match(icon(100), /aria-label="Overcast"/);
  });

  it("takes a size", () => {
    assert.match(icon(0, 22), /width="22" height="22"/);
  });
});

describe("worstWeatherIcon", () => {
  it("shows the worst weather of the 24 hours", () => {
    const h = hourly([0, 0, 0], { weather_code: [0, 95, 61] });
    assert.equal(worstWeatherIcon(h), icon(95, 22));
  });
});

describe("precipitation", () => {
  it("counts hours from 0.1 mm as wet", () => {
    const h = hourly([0, 0.09, 0.1, 2]);
    assert.deepEqual(precipitation(h, metric), { wet: [2, 3], kind: "rain", amount: "2 mm" });
  });

  it("uses the same threshold in inches", () => {
    const h = hourly([0.0039, 0.004, 0.1]);
    assert.deepEqual(precipitation(h, imperial), { wet: [1, 2], kind: "rain", amount: "0.1 in" });
  });

  it("tells rain from snow", () => {
    const precip = [1, 1, 0];
    assert.equal(precipitation(hourly(precip, { snowfall: [0.7, 0.7, 0] }), metric).kind, "snow");
    assert.equal(precipitation(hourly(precip, { snowfall: [0.7, 0, 0] }), metric).kind, "rain/snow");
    // Snow in a dry hour doesn't count.
    assert.equal(precipitation(hourly(precip, { snowfall: [0, 0, 0.01] }), metric).kind, "rain");
  });

  it("shows amounts below the rounding as less than", () => {
    assert.equal(precipitation(hourly([0.2, 0.3]), metric).amount, "&lt;1 mm");
    assert.equal(precipitation(hourly([0.02]), imperial).amount, "&lt;0.1 in");
  });
});

describe("summary", () => {
  const d = daily();
  /**
   * The summary for the given hours, in metric units.
   * @param {number[]} precip Precipitation per hour.
   * @param {object} [extra] Other hourly fields to replace.
   * @returns {string} The summary's HTML.
   */
  const text = (precip, extra) => {
    const h = hourly(precip, extra);
    return summary(h, d, precipitation(h, metric));
  };

  it("says when it stays dry, with today's range", () => {
    assert.equal(text(wetAt([])), '<strong>Dry for the next 24 hours</strong><br><span class="muted">Today -2° / 5°</span>');
  });

  it("gives start and end of the first spell", () => {
    assert.match(text(wetAt([2, 3, 4])), /<strong>Rain from 17:00 until 20:00<\/strong>/);
  });

  it("leaves out the start when it rains now", () => {
    assert.match(text(wetAt([0, 1])), /<strong>Rain until 17:00<\/strong>/);
  });

  it("leaves out the end when it rains to the end of the 24 hours", () => {
    assert.match(text(wetAt([22, 23])), /<strong>Rain from 13:00<\/strong>/);
  });

  it("says when the next spell starts", () => {
    assert.match(text(wetAt([0, 5, 6, 20])), /<strong>Rain until 16:00, again from 20:00<\/strong>/);
  });

  it("names snow", () => {
    assert.match(text(wetAt([3]), { snowfall: wetAt([3]) }), /<strong>Snow from 18:00 until 19:00<\/strong>/);
  });
});

describe("chart", () => {
  /**
   * The chart for the given hours, in metric units.
   * @param {number[]} precip Precipitation per hour.
   * @param {object} [extra] Other hourly fields to replace.
   * @returns {object} What chart() returns.
   */
  const draw = (precip, extra) => {
    const h = hourly(precip, extra);
    return chart(h, precipitation(h, metric), metric);
  };

  it("puts range and amount in the legend", () => {
    const { legend } = draw(wetAt([3, 4]));
    assert.match(legend, /0 to 23 °C/);
    assert.match(legend, /2 mm rain/);
  });

  it("says dry in the legend and draws no bars when dry", () => {
    const { legend, bars } = draw(wetAt([]));
    assert.match(legend, /dry/);
    assert.equal(bars.trim(), "");
  });

  it("draws a point per hour, a bar per wet hour and a label every 3 hours", () => {
    const { line, area, bars, ticks } = draw(wetAt([3, 4]));
    assert.equal(line.split(" L").length, 24);
    assert.ok(area.startsWith(line) && area.endsWith(" Z"));
    assert.equal(bars.match(/M/g).length, 2);
    assert.equal(ticks.match(/class="muted"/g).length, 8);
    assert.match(ticks, /<div class="muted">15<\/div>/);
  });

  it("shows each labelled hour's weather, with a moon at night", () => {
    const codes = Array.from({ length: 24 }, (_, i) => [0, 61, 71, 3][i % 4]); // hour 12 is clear at night
    const h = hourly(wetAt([]), { weather_code: codes });
    const { ticks } = chart(h, precipitation(h, metric), metric);
    assert.equal(ticks.match(/<svg/g).length, 8);
    for (let i = 0; i < 24; i += 3) assert.ok(ticks.includes(icon(codes[i], 16, !h.is_day[i])), `hour ${i}`);
    assert.ok(ticks.includes(icon(0, 16, true)));
  });

  it("scales bars to 1 mm, or to the wettest hour above it", () => {
    assert.match(draw([0.5, 0]).bars, /v-12\.0 /);
    assert.match(draw([2, 4]).bars, /v-12\.0 .* v-24\.0 /);
  });

  it("copes with a flat temperature", () => {
    const { line, legend } = draw(wetAt([]), { temperature_2m: Array(24).fill(3) });
    assert.doesNotMatch(line, /NaN|Infinity/);
    assert.match(legend, /3 to 3 °C/);
  });
});

describe("days", () => {
  it("draws a row per day, starting with today", () => {
    const rows = days(daily()).split('<div class="day">').slice(1);
    assert.equal(rows.length, 7);
    assert.match(rows[0], /^<span>Today<\/span>/);
    assert.match(rows[1], /^<span>Thu<\/span>/);
    assert.match(rows[6], /aria-label="Thunderstorm"/);
  });

  it("shows the chance of rain from 30 %", () => {
    const pops = [...days(daily()).matchAll(/<span class="num rain">(.*?)<\/span>/g)].map((m) => m[1]);
    assert.deepEqual(pops, ["", "", "30%", "50%", "80%", "100%", ""]);
  });

  it("puts all range bars on the week's scale", () => {
    const html = days(daily());
    assert.match(html, /left:0\.0%;width:53\.8/); // -2 to 5 of -2 to 11
    assert.match(html, /left:46\.2%;width:53\.8/); // 4 to 11
  });

  it("copes with the same temperature all week", () => {
    const same = Array(7).fill(4);
    assert.doesNotMatch(days(daily({ temperature_2m_min: same, temperature_2m_max: same })), /NaN|Infinity/);
  });
});
