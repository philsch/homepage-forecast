# homepage-forecast

Weather forecast tile for [gethomepage](https://gethomepage.dev/)'s iframe
widget: when it rains in the next 24 hours, a 24-hour temperature curve and
the next seven days. A single static page, no API key, data from
[Open-Meteo](https://open-meteo.com/).

See the **[live demo](https://philsch.github.io/homepage-forecast/demo.html)**
for what the widget looks like in a gethomepage-style dashboard.

[![The widget for Bergen, Longyearbyen and Dubai](docs/demo.png)](https://philsch.github.io/homepage-forecast/demo.html)

## Usage

Add a service with an iframe widget to your `services.yaml` and put your
location into the URL after the `#`:

```yaml
- Weather:
    icon: mdi-weather-partly-cloudy
    widget:
      type: iframe
      name: Weather forecast
      src: https://philsch.github.io/homepage-forecast/#lat=52.52&lon=13.405
      classes: h-96
```

| Setting | Example     | Default  | Meaning                                   |
| ------- | ----------- | -------- | ----------------------------------------- |
| `lat`   | `52.52`     | required | Latitude in degrees, north is positive    |
| `lon`   | `13.405`    | required | Longitude in degrees, east is positive    |
| `units` | `imperial`  | `metric` | `metric` (°C, mm) or `imperial` (°F, in)  |

Times are shown in the location's time zone. The page is sized for
`classes: h-96`, the widget's tallest height, and made for Homepage's dark
themes: its background is transparent, the text light.

## Privacy

Settings after the `#` stay in your browser: browsers never send that part of
a URL to the server, so GitHub Pages does not see your location. Your browser
fetches the forecast from Open-Meteo directly, when the dashboard opens and
every 30 minutes (every minute while updates fail); Open-Meteo sees the
coordinates and your IP address.

## Self-hosting

The page is a single file, `index.html`, with no other files to load. To serve
it yourself instead, download it (right-click
<https://philsch.github.io/homepage-forecast/index.html> and choose "Save link
as…"), put it on any static web server and use your URL in `src`, keeping the
`#` settings.

## Development

The source is split so that it can be unit tested; a build puts it back
together into the single page:

| Path               | Content                                                     |
| ------------------ | ----------------------------------------------------------- |
| `src/index.html`   | Markup and CSS                                              |
| `src/forecast.js`  | What the page computes, as functions without side effects   |
| `src/main.js`      | Reads the settings, fetches, puts the results on the page   |
| `src/demo.html`    | Demo page: the widget for several places, in frames         |
| `test/`            | Unit tests for `forecast.js` (Node's built-in test runner)  |
| `scripts/build.js` | Inlines the scripts into `dist/index.html`; copies the demo |
| `scripts/serve.js` | Serves `src/` or `dist/` on localhost, to try the pages     |

```sh
npm ci
npm test        # unit tests
npm run lint    # ESLint (scripts), Stylelint (CSS), HTMLHint (markup)
npm run build   # writes dist/index.html and dist/demo.html
npm run demo    # serves src/ on http://localhost:8080/demo.html
```

`npm run demo` serves the source without a build, so a change shows after a
reload. <http://localhost:8080/demo.html> is the demo, with live weather for
places that differ a lot, and
`http://localhost:8080/index.html#lat=52.52&lon=13.405` the widget alone. `npm run demo -- dist` serves the built pages instead; set
`PORT` to use another port.

GitHub Actions runs the checks for every pull request and publishes the built
pages on GitHub Pages for every push to `main`.

## Data

Weather data by [Open-Meteo](https://open-meteo.com/), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its free API is for
non-commercial use. This project is not affiliated with gethomepage or
Open-Meteo.

## AI assistance

Much of this code was written with Claude Code, an AI coding assistant. Every
change is reviewed and tested by the maintainer before it is merged.

## License

[MIT](LICENSE)
