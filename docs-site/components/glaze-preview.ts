/**
 * Shared pieces for the Cookbook `Preview` frames that run Glaze in the
 * browser (`schemes/theme-playground.ts`, `okhst/ramp-explorer.ts`).
 *
 * A frame loads the browser bundle `docs-site/demo-bundle.ts` builds through
 * its `scripts`, and paints its own chrome — page, text, borders, controls —
 * with the `UI_DEMO` theme, resolved here at build time for light and dark.
 * The chrome follows `prefers-color-scheme`, which in Chromium is the site's
 * light or dark appearance.
 */

import { UI_DEMO, UI_ROLES } from './demo-themes';
import { resolveDemo } from './glaze-docs';
import type { PreviewSource } from './glaze-docs';

/** The browser bundle `docs-site/demo-bundle.ts` writes to `public/`. */
export const GLAZE_SCRIPT = '/demo/glaze.iife.js';

/** A preview that runs the bundle, with the frame's height before it fits. */
export interface GlazePreviewSource extends PreviewSource {
  scripts: string[];
  /** The frame's height on a desktop-width page, so it doesn't grow on load. */
  height: string;
}

/**
 * CSS custom property per `UI_ROLES` part, named after the role
 * (`textSoft` → `--text-soft`), and the `UI_DEMO` color it takes.
 */
export function roleVars(): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [role, name] of Object.entries(UI_ROLES)) {
    if (name) vars[role.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = name;
  }
  return vars;
}

/** Keep the range input and label inside their UniAria parts in both frames. */
export function slider(
  id: string,
  label: string,
  value: number,
  max = 100,
  min = 0,
  hint?: string,
): string {
  return `<glaze-slider id="${id}-slider" default-value="${value}" min-value="${min}" max-value="${max}">
    <div data-uni="slider" class="field">
      <span data-element="Label">${label}</span>
      <output data-element="Output" aria-live="off"></output>
      <div data-element="Track">
        <div data-element="Fill"></div>
        <div data-element="Thumb">
          <input data-element="Input" type="range" id="${id}">
        </div>
      </div>
      ${hint ? `<small data-element="Description">${hint}</small>` : ''}
    </div>
  </glaze-slider>`;
}

export function radioGroup(
  name: string,
  label: string,
  options: Record<string, string>,
  selected?: string,
): string {
  const radios = Object.entries(options).map(
    ([value, text]) =>
      `<glaze-radio value="${value}">
        <label data-uni="radio">
          <input data-element="Input" type="radio" name="${name}" value="${value}"${selected === value ? ' checked' : ''}>
          <span data-element="Label">${text}</span>
        </label>
      </glaze-radio>`,
  );
  return `<glaze-radio-group id="${name}" name="${name}">
    <fieldset class="segmented" data-uni="radio-group">
      <legend data-element="Label" class="visually-hidden">${label}</legend>
      ${radios.join('\n      ')}
    </fieldset>
  </glaze-radio-group>`;
}

/**
 * The frame's base stylesheet: the `roleVars()` properties in light and in
 * dark, the page they paint, and the controls the frames share (`.field` for a
 * labelled range with its value, `.segmented` for a radio group, buttons,
 * checkboxes, and `code`).
 */
export function previewBaseCss(): string {
  const { colors } = resolveDemo(UI_DEMO);
  const vars = Object.entries(roleVars());
  const declarations = (scheme: 'light' | 'dark') =>
    vars.map(([v, name]) => `--${v}: ${colors[name][scheme]};`).join(' ');

  return `:root {
  color-scheme: light dark;
  ${declarations('light')}
}
@media (prefers-color-scheme: dark) {
  :root { ${declarations('dark')} }
}
html { background: var(--page); color: var(--text); }
body { margin: 0; font: 15px/1.5 system-ui, -apple-system, 'Segoe UI', sans-serif; }
[hidden] { display: none !important; }
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.field {
  display: grid;
  grid-template-columns: 1fr auto;
  align-items: center;
  column-gap: 8px;
}
.field [data-element='Label'] { font-weight: 600; }
.field output { color: var(--text-soft); font-variant-numeric: tabular-nums; }
.field small { grid-column: 1 / -1; font-size: 12px; color: var(--text-soft); }
.field [data-element='Track'] {
  grid-column: 1 / -1;
  position: relative;
  height: 28px;
  margin-inline: 8px;
  cursor: pointer;
}
.field [data-element='Track']::before, .field [data-element='Fill'] {
  position: absolute;
  top: 12px;
  height: 4px;
  border-radius: 2px;
}
.field [data-element='Track']::before {
  content: '';
  inset-inline: 0;
  background: var(--border);
}
.field [data-element='Fill'] {
  inset-inline: var(--slider-start) calc(100% - var(--slider-end));
  background: var(--accent);
}
.field [data-element='Thumb'] {
  position: absolute;
  inset-inline-start: var(--slider-position);
  top: 50%;
  transform: translate(-50%, -50%);
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 0 2px var(--page);
}
.field [data-element='Thumb'][data-dragging] { cursor: grabbing; }
input[type='checkbox'] {
  width: 16px;
  height: 16px;
  margin: 0;
  accent-color: var(--accent);
}
.segmented {
  display: flex;
  margin: 0;
  padding: 2px;
  border: 1px solid var(--border);
  border-radius: 8px;
}
.segmented glaze-radio { flex: 1; }
.segmented label {
  display: block;
  position: relative;
  padding: 6px 12px;
  border-radius: 6px;
  text-align: center;
  white-space: nowrap;
  cursor: pointer;
}
.segmented input { position: absolute; inset: 0; margin: 0; opacity: 0; cursor: pointer; }
.segmented label:has(:checked) { background: var(--accent); color: var(--accent-label); }
@media (forced-colors: active) {
  .field [data-element='Track']::before { background: CanvasText; }
  .field [data-element='Thumb'], .field [data-element='Fill'] {
    forced-color-adjust: none;
    background: Highlight;
  }
  .segmented label:has(:checked) {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }
}
.segmented label:has(:focus-visible),
button:focus-visible,
input[type='checkbox']:focus-visible,
.field [data-element='Thumb']:has(:focus-visible),
summary:focus-visible {
  outline: 2px solid var(--text);
  outline-offset: 2px;
}
button {
  padding: 7px 14px;
  border: 1px solid var(--border);
  border-radius: 8px;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
code, pre {
  font: 13px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
}
code {
  padding: 8px 10px;
  border-radius: 6px;
  background: var(--card);
}`;
}
