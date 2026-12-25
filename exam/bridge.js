// Bridge to the host app (MNN Learning). Replaces the standalone Firebase auth:
// login + Premium status come from the parent window via postMessage.
let _handler = null;
let _seen = false;
let _state = { user: null, isPremium: false, memberId: null, name: "", dark: false };
const EMBEDDED = window.parent && window.parent !== window;

export function getHostState() { return _state; }
export function postToHost(type, extra) {
  if (EMBEDDED) window.parent.postMessage({ source: "mnn-exam", type, ...(extra || {}) }, window.location.origin);
}

function emit() {
  if (_handler) _handler(_state.user ? { uid: _state.user.uid, email: _state.user.email, displayName: _state.name } : null);
}

window.addEventListener("message", (ev) => {
  if (ev.origin !== window.location.origin) return;
  const d = ev.data;
  if (!d || d.source !== "mnn-host" || d.type !== "state") return;
  const prev = _state, first = !_seen;
  _seen = true;
  if (d.ui) document.documentElement.setAttribute("data-ui", d.ui);
  _state = { user: d.user || null, isPremium: !!d.isPremium, memberId: d.memberId || null, name: d.name || "", dark: !!d.dark };
  window.dispatchEvent(new CustomEvent("mnn-host-state", { detail: _state }));
  const changed = first || (prev.user && prev.user.uid) !== (_state.user && _state.user.uid) || prev.isPremium !== _state.isPremium;
  if (changed) emit();
});

export function isFirebaseConfigured() { return true; }
export function watchAuthState(cb) {
  _handler = cb;
  if (EMBEDDED) postToHost("ready");
  else cb(null);
}
const unsupported = () => Promise.reject(new Error("handled-by-host"));
export const loginWithEmail = unsupported;
export const registerWithEmail = unsupported;
export const resetPassword = unsupported;
export async function logout() {}
export async function checkAccessStatus() {
  return { hasAccess: _state.isPremium, isPremiumMNN: _state.isPremium, jlptSimAccess: false, memberId: _state.memberId, error: null };
}
export function cacheAccessStatus() {}
export function readCachedAccessStatus() { return null; }
export function clearAccessCache() {}
