import React from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App.jsx";
import "./index.css";

// A new deploy's service worker installs itself in the background and (per
// registerType: "autoUpdate" in vite.config.js) skips the normal "waiting"
// step — but the page that's already open keeps running the OLD cached
// bundle until something tells it a new one took over. Nothing did before
// this: the plugin's own auto-injected registration snippet is a bare
// `navigator.serviceWorker.register()` call with no update handling at
// all, which is why reopening the same tab after a deploy kept showing
// stale content until the user manually cleared the site's storage.
//
// Reloading the instant an update is found would be worse, not better —
// this app persists most state immediately but a few screens (pasting a
// chat-bot reply into Молитвы, a card-edit form) hold not-yet-saved text
// in plain component state, and a reload mid-edit would silently drop it.
// So an update is only ever applied at a moment nothing could be mid-edit:
// right as the page comes back into view after being backgrounded/closed
// and reopened (never while already in the foreground). That also happens
// to be exactly the "reopened the app, still shows the old version"
// moment this was built to fix, and each such reopen first asks the
// service worker to check for an update — standard browsers only do that
// check on their own roughly once a day, far slower than this app ships.
if ("serviceWorker" in navigator) {
  let needsReload = false;
  registerSW({
    immediate: true,
    // registerType: "autoUpdate" (vite.config.js) makes a new service
    // worker skip-wait and activate on its own — vite-plugin-pwa's default
    // reaction to that is to call window.location.reload() the instant it
    // happens, with no way to opt out short of overriding onNeedReload
    // (not onNeedRefresh, which this file used at first and which this
    // registerType simply never calls — a dead callback, silently
    // ignored). Overriding it here is what makes the deferral below
    // possible at all.
    onNeedReload() {
      needsReload = true;
    },
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    if (needsReload) {
      window.location.reload();
    } else {
      navigator.serviceWorker.getRegistration().then((reg) => reg && reg.update());
    }
  });
}

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
