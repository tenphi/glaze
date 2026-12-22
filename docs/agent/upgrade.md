# Upgrade Glaze

Save the resolved colors before the update, compare them after it, and look at every difference:

```ts
const before = theme.json({ format: 'hex', modes: { highContrast: true } });
```

| From | Do |
| --- | --- |
| 3.0–3.3 | Shadows and glows need another `intensity` for the same look: a step is now equally visible in light and dark. Remove tricks that made light shadows deeper. |
| 2.x | Re-author shadows: `intensity` is a number of tones, `fg` is the **object** that casts the shadow (never the text), old `tuning` fields are gone. |
| 2.x | Check dark: steps from a base are even now, so some dark colors move by a few tones. |
| 2.x | Fix what now throws: misspelled contrast presets, windows with `lo > hi`, `[50, '+20']` without a `base`, broken hex. |
| 2.x | `role: 'surface'` on `glaze.color()` fills with an APCA floor. |
| 2.x | Export snapshots with shadows again. |
| 1.x | `formatRgb(h, s, l)` and the other writers take 0–1: drop `* 100`. |
| Before 0.14 | `lightness` is `tone`, `lightLightness` is `lightTone`, `darkCurve` is gone. Check values in the middle of the scale. |

1. Read the installed version and the lockfile. Update with the project's package manager.
2. Run the type check: it finds removed options.
3. Run `npx @tenphi/glaze inspect <file>` and [fix every ✗](fix.md).
4. Compare with the saved colors and tell the user what moved.

[Details for each version](../migration.md)
