import { glaze } from './glaze';
import { paintOver } from './composite';
import type { ResolvedColor, ResolvedColorVariant } from './types';

const hexOf = (v: ResolvedColorVariant): string => glaze.format(v, 'hex');
const light = (value: string): ResolvedColorVariant =>
  glaze.color(value).resolve().light;

describe('glaze.composite', () => {
  it('paints in gamma-encoded sRGB, as browsers do', () => {
    const halfBlack = { ...light('#000000'), alpha: 0.5 };
    // 50% black over white is the gamma midpoint (#808080 once rounded), not
    // linear-light gray (#bcbcbc).
    expect(
      glaze.format(glaze.composite(halfBlack, light('#ffffff')), 'rgb'),
    ).toBe('rgb(127.5 127.5 127.5)');

    const fill = glaze.color({ from: '#ff000080', keepAlpha: true });
    const painted = glaze.composite(fill.resolve().light, light('#ffffff'));
    expect(hexOf(painted)).toBe('#ff7f7f');
    expect(painted.alpha).toBe(1);
    expect(painted.pastel).toBe(false);
  });

  it('returns an opaque top as itself and a clear top as the bottom', () => {
    const top = light('#7a4dbf');
    const bottom = light('#f4f1ea');
    expect(glaze.composite(top, bottom)).toEqual({ ...top, alpha: 1 });
    expect(glaze.composite({ ...top, alpha: 0 }, bottom)).toEqual(bottom);
  });

  it('paints the bottom as opaque', () => {
    const top = { ...light('#7a4dbf'), alpha: 0.4 };
    const bottom = light('#f4f1ea');
    expect(glaze.composite(top, { ...bottom, alpha: 0.2 })).toEqual(
      glaze.composite(top, bottom),
    );
  });

  it("reads each side's pastel flag", () => {
    const vivid = glaze.color('#26fcb2').resolve().light;
    const pastel = glaze.color('#26fcb2', { pastel: true }).resolve().light;
    const page = light('#ffffff');
    expect(hexOf(glaze.composite({ ...pastel, alpha: 0.5 }, page))).not.toBe(
      hexOf(glaze.composite({ ...vivid, alpha: 0.5 }, page)),
    );
  });

  it('lands between the two colors', () => {
    const top = { ...light('#1d4ed8'), alpha: 0.3 };
    const bottom = light('#ffffff');
    const painted = glaze.composite(top, bottom);
    expect(painted.t).toBeLessThan(bottom.t);
    expect(painted.t).toBeGreaterThan(top.t);
  });
});

describe('paintOver', () => {
  const resolved = (value: string, opacity?: number): ResolvedColor =>
    glaze.color({ from: value, opacity }).resolve();

  it('returns an opaque base itself, without reading the backdrop', () => {
    const base = resolved('#7a4dbf');
    const backdrop = vi.fn(() => resolved('#ffffff'));
    expect(paintOver(base, backdrop)).toBe(base);
    expect(backdrop).not.toHaveBeenCalled();
  });

  it('paints every translucent scheme over the same scheme of the backdrop', () => {
    const base = resolved('#7a4dbf', 0.3);
    const backdrop = resolved('#ffffff');
    const painted = paintOver(base, () => backdrop);
    expect(painted.name).toBe(base.name);
    for (const scheme of [
      'light',
      'dark',
      'lightContrast',
      'darkContrast',
    ] as const) {
      expect(painted[scheme]).toEqual(
        glaze.composite(base[scheme], backdrop[scheme]),
      );
    }
  });
});
