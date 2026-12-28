// True inside a deployed or previewed Cloudflare Worker, false in `next dev`.
// A Worker has no disk and no Python, so it cannot rebuild the public pages.
export function onWorker() {
  return typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
}
