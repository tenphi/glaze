---
'@tenphi/glaze': minor
---

Shadow and glow `intensity` is now measured in lighting tone: the tone curve with a 0.02 flare (new `LIGHTING_EPS`, near APCA's black threshold) in place of WCAG's 0.05. On the old axis a faint shadow on a dark surface read about twice as strong as the same step on white; now the same `intensity` reads alike in light and dark. Expect more opacity on light surfaces and less on dark ones (a 6-tone shadow: α 0.081 → 0.101 on white, 0.477 → 0.303 on a tone-10 surface). To keep a shadow's dark look, raise its `intensity`. Surfaces, contrast and stored tones are unchanged. HDR glows land their target in lighting tone too (a 12-tone glow on white with 1 stop of headroom: `color(srgb 1.2332 …)`, was 1.1813); DTCG's `hdr.tone` stays on the ordinary tone axis.
