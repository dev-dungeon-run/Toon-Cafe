// Resolves links against the site root instead of the domain root, so the
// same files work when served by the Express app ("/") and from a GitHub
// Pages project folder ("/<repository>/").
const SITE_ROOT = new URL("../../", import.meta.url);

export function siteUrl(path = "") {
  return new URL(String(path).replace(/^\/+/, ""), SITE_ROOT).href;
}

// Program posters stored as "/images/..." in the database become site-relative.
export function assetUrl(path) {
  if (typeof path !== "string" || !path.trim()) return "";
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path)) return path;
  return siteUrl(path);
}

// The current page's path relative to the site root, e.g. "frontend/home/home.html".
export function sitePath(pathname = window.location.pathname) {
  const rootPath = SITE_ROOT.pathname;
  const path = pathname.startsWith(rootPath) ? pathname.slice(rootPath.length) : pathname.replace(/^\/+/, "");
  return path.toLowerCase();
}

// A same-origin destination, expressed relative to the site, that is safe to redirect to.
export function safeSiteDestination(requested, fallback = "frontend/home/home.html") {
  if (requested) {
    try {
      const destination = new URL(requested, SITE_ROOT);
      if (destination.origin === SITE_ROOT.origin && destination.pathname.startsWith(SITE_ROOT.pathname)) {
        return destination.href;
      }
    } catch {
      // Fall through to the fallback for malformed destinations.
    }
  }
  return siteUrl(fallback);
}
