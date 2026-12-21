/** A Cookbook preview is an isolated document with its own element registry. */
import { checkbox } from '@uniaria/core/checkbox';
import { slider } from '@uniaria/core/slider';
import { defineElement } from '@uniaria/elements';
import type { UniSliderElement } from '@uniaria/elements/slider';
import { defineControls } from './components/behaviors';

defineControls();
defineElement(checkbox, { prefix: 'glaze' });
defineElement(slider, { prefix: 'glaze' });

// Match the hue output and spoken value to the unit on the color wheel.
const hue = document.querySelector<UniSliderElement>('#hue-slider');
if (hue)
  hue.formatOptions = { style: 'unit', unit: 'degree', unitDisplay: 'narrow' };

export {
  glaze,
  contrastRatioFromLuminance,
  formatOklch,
  fromTone,
  gamutClampedLuminance,
  okhslToLinearSrgb,
  okhslToSrgb,
  resolveContrastForLevel,
  variantToOkhsl,
} from '../src/index';
