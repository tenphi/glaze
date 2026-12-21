import { button } from '@uniaria/core/button';
import { radio } from '@uniaria/core/radio';
import { radioGroup } from '@uniaria/core/radio-group';
import { defineElement } from '@uniaria/elements';

/** Shared by the homepage and the two isolated preview documents. */
export function defineControls() {
  defineElement(button, { prefix: 'glaze' });
  defineElement(radioGroup, { prefix: 'glaze' });
  defineElement(radio, { prefix: 'glaze' });
}
