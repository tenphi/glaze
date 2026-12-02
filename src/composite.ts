/**
 * Browser compositing of resolved variants: what a translucent color paints
 * over another (`glaze.composite()`), and the painted base a token's
 * `backdrop` makes it measure against.
 *
 * Compositing is `source-over` on gamma-encoded sRGB, as browsers paint it
 * (50% black over white is the gamma midpoint, `rgb(127.5 127.5 127.5)`, not
 * linear-light gray): `compositeOverGamma`, the model transparent mixes and
 * shadows / glows use too. The result is opaque and in standard (non-pastel)
 * OKHSL, read back from the painted sRGB.
 */

import { SCHEMES, assertVariant } from './formatters';
import {
  compositeOverGamma,
  okhslToSrgb,
  srgbToOkhsl,
  toDisplayGamma,
} from './okhsl-color-math';
import { okhslToOkhst, variantToOkhsl } from './okhst';
import type { ResolvedColor, ResolvedColorVariant } from './types';

/** A variant's gamma-encoded sRGB, clamped to 0–1, with its own pastel flag. */
function srgbOf(v: ResolvedColorVariant): [number, number, number] {
  const { h, s, l } = variantToOkhsl(v);
  return okhslToSrgb(h, s, l, v.pastel ?? false);
}

/**
 * The opaque color `top` paints over `bottom`. `bottom` is painted as opaque
 * (its alpha is ignored). An opaque `top` comes back as itself, and a fully
 * transparent one as `bottom`, both with `alpha: 1`, so nothing round-trips
 * through sRGB when it doesn't have to. An HDR value is not composited: the
 * result is SDR. A variant without finite `h`, `s`, `t` and `alpha` throws.
 */
export function compositeVariant(
  top: ResolvedColorVariant,
  bottom: ResolvedColorVariant,
): ResolvedColorVariant {
  assertVariant(top, 'glaze.composite() top');
  assertVariant({ ...bottom, alpha: 1 }, 'glaze.composite() bottom');
  if (top.alpha >= 1) return opaque(top);
  if (top.alpha <= 0) return opaque(bottom);
  const painted = toDisplayGamma(
    compositeOverGamma(srgbOf(bottom), srgbOf(top), top.alpha),
  );
  const [h, s, l] = srgbToOkhsl(painted);
  const { t } = okhslToOkhst({ h, s, l });
  return { h, s, t, alpha: 1, pastel: false };
}

function opaque(v: ResolvedColorVariant): ResolvedColorVariant {
  const out: ResolvedColorVariant = { h: v.h, s: v.s, t: v.t, alpha: 1 };
  if (v.pastel !== undefined) out.pastel = v.pastel;
  return out;
}

/**
 * A token's `base` as the browser paints it over `backdrop`, per scheme. A
 * scheme where the base is opaque keeps the base's own variant; when the base
 * is opaque in every scheme, the base itself comes back (same object), so a
 * token with an opaque base resolves exactly as it would without a backdrop.
 * `backdrop` is read only when some scheme needs it.
 */
export function paintOver(
  base: ResolvedColor,
  backdrop: () => ResolvedColor,
): ResolvedColor {
  if (SCHEMES.every((scheme) => base[scheme].alpha >= 1)) return base;
  const under = backdrop();
  const painted: ResolvedColor = { ...base };
  for (const scheme of SCHEMES) {
    if (base[scheme].alpha < 1) {
      painted[scheme] = compositeVariant(base[scheme], under[scheme]);
    }
  }
  return painted;
}
