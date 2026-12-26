// The page can arrive while one of its scripts is refused or lost, most often right after a new version goes
// live. It then looks finished, but no button works. Loading it again is what anyone would do, so this does it.

const TRIES = "swalpa:reloads";

/** Goes into the page itself, because it has to run before any script file. Gives up after two tries. */
export const RELOAD_IF_BROKEN = `addEventListener("error", function (event) {
  var file = event.target;
  if (!file || file.tagName !== "SCRIPT" || file.src.indexOf("/_next/") < 0) return;
  if (window.isReady || window.isReloading) return;
  try {
    var tries = Number(sessionStorage.getItem("${TRIES}")) || 0;
    if (tries >= 2) return;
    sessionStorage.setItem("${TRIES}", tries + 1);
  } catch (blocked) {
    return;
  }
  window.isReloading = true;
  setTimeout(function () { location.reload(); }, 1000 * (tries + 1));
}, true);`;

/** Buttons work now. Never reload in the middle of a conversation. */
export function markReady() {
  Object.assign(window, { isReady: true });
  try {
    sessionStorage.removeItem(TRIES);
  } catch {
    // Then it was never set either.
  }
}
