const FLASH_COOKIE = 'flash';
const FLASH_MS = 10000;
const NOT_FOUND_MESSAGE = 'This page does not exist.';

/**
 * Adds res.locals.path, res.flash, res.page and res.notFound.
 * res.page renders a full page, or only the page body for HTMX requests.
 * res.notFound sends the 404 page with a message.
 */
function pageHelpers(req, res, next) {
  res.locals.path = req.path;
  res.flash = (message) => {
    res.cookie(FLASH_COOKIE, message, { signed: true, maxAge: FLASH_MS });
  };

  res.page = (view, data = {}) => {
    const isPartial = req.get('HX-Request') && !req.get('HX-History-Restore-Request');
    const flash = req.signedCookies[FLASH_COOKIE];
    if (flash) res.clearCookie(FLASH_COOKIE);
    res.render(view, { ...data, flash, layout: isPartial ? false : 'main' });
  };

  res.notFound = (message = NOT_FOUND_MESSAGE) => res.status(404).page('error', { title: 'Not found', message });

  next();
}

module.exports = { pageHelpers };
