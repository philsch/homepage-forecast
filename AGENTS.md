# Agent instructions

## Architectural design rules

- **Settings live in the URL fragment.** Location, units and any new setting
  are read from the part after `#` (`#lat=…&lon=…&units=…`), never from the
  query string or the path. Browsers don't send the fragment to the server
  hosting the page, so that server never learns the user's location.

## Commenting

- **Describe functions in JSDoc blocks:** a `/** … */` block right above the
  function, with `@param` and `@returns` where they add something.

## Checks

Run `npm run lint` before committing.
