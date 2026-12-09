# homepage-forecast

Weather forecast tile for [gethomepage](https://gethomepage.dev/)'s iframe
widget: when it rains in the next 24 hours, a 24-hour temperature curve and
the next seven days. A single static page, no API key, data from
[Open-Meteo](https://open-meteo.com/).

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
it yourself instead, download it from
<https://philsch.github.io/homepage-forecast/index.html> (or build it, see
below), put it on any static web server and use its URL in `src`, keeping the
`#` settings.

## Development

The source is split so that it can be unit tested; a build puts it back
together into the single page:

| Path               | Content                                                    |
| ------------------ | ---------------------------------------------------------- |
| `src/index.html`   | Markup and CSS                                             |
| `src/forecast.js`  | What the page computes, as functions without side effects  |
| `src/main.js`      | Reads the settings, fetches, puts the results on the page  |
| `test/`            | Unit tests for `forecast.js` (Node's built-in test runner) |
| `scripts/build.js` | Inlines the scripts into `dist/index.html`                 |

```sh
npm ci
npm test        # unit tests
npm run lint    # ESLint (scripts), Stylelint (CSS), HTMLHint (markup)
npm run build   # writes dist/index.html
```

Open `dist/index.html#lat=52.52&lon=13.405` in a browser to try the built
page. `src/index.html` runs unbuilt too, but browsers load its script only over
HTTP, for example with `python3 -m http.server -d src`.

GitHub Actions runs the checks for every pull request and publishes the built
page on GitHub Pages for every push to `main`.

## Data

Weather data by [Open-Meteo](https://open-meteo.com/), licensed under
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Its free API is for
non-commercial use. This project is not affiliated with gethomepage or
Open-Meteo.

## License

[MIT](LICENSE)
