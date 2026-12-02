---
'@tenphi/glaze': minor
---

Partial tone windows: a `lightTone` / `darkTone` written as an object may set only some of `lo`, `hi` and `eps`, and the rest come from the window it overrides — the live global one for a theme or token override, the current one in `glaze.configure()`, the parent's in `extend()`. `{ darkTone: { hi: 100 } }` lets black flip all the way to white in dark mode while `lo` keeps following a later `configure({ darkTone })`. An object window without `eps` used to throw; it now takes the `eps` of the window under it. Types: `GlazeConfig` and `GlazeConfigOverride` now type the windows as `ToneWindowInput` (a `ToneWindow` or a partial object), so code that reads an override's window as a `ToneWindow` needs a cast; the `config` of a theme or token snapshot is the new `GlazeConfigSnapshot`, whose windows stay whole.
