# Agent instructions

## Architectural design rules

- **Settings live in the URL fragment.** Location, units and any new setting
  are read from the part after `#` (`#lat=…&lon=…&units=…`), never from the
  query string or the path. Browsers don't send the fragment to the server
  hosting the page, so that server never learns the user's location.
- **The built page is a single file.** `npm run build` inlines `src/main.js`
  and its imports into `dist/index.html`; the page must not load anything
  besides the Open-Meteo forecast.
- **The demo is a separate page.** `src/demo.html` frames `index.html` for
  several locations in a mock-up of a gethomepage dashboard. It stays static
  HTML and CSS that loads nothing else, and keeps saying plainly that it is
  a demo, not gethomepage and not affiliated with it.
- **Computing stays separate from the page.** `src/forecast.js` holds the
  logic as functions that take their inputs as arguments and return values
  or HTML strings, with no DOM access or globals, so they can be unit tested.
  `src/main.js` only reads the settings, fetches and writes to the DOM.

## Commenting

- **Describe functions in JSDoc blocks:** a `/** … */` block right above the
  function, with `@param` and `@returns` where they add something.

## Checks

Run `npm run lint` and `npm test` before committing, and add tests to
`test/` for changes to `src/forecast.js`.
