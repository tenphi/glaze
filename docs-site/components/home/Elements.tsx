import {
  createElement,
  type ComponentProps,
  type ReactNode,
  type HTMLAttributes,
} from 'react';
import { tasty } from '@tenphi/cookbook/styling';

// Keep the native button as the flex/grid item and focus target. UniAria
// dispatches one press on the surrounding host for pointer and keyboard input.
const Host = tasty({
  as: (props: HTMLAttributes<HTMLElement>) =>
    createElement('glaze-button', props),
  styles: { display: 'contents' },
});

export function Button(props: ComponentProps<'button'>) {
  return (
    <Host>
      <button type="button" data-uni="button" {...props} />
    </Host>
  );
}

export function RadioGroup(props: { name: string; children: ReactNode }) {
  return createElement('glaze-radio-group', props);
}

export function Radio(props: { value: string; children: ReactNode }) {
  return createElement('glaze-radio', props);
}

// In dark mode let the surface cast a dark shadow, keeping the bright outline thin.
export const cardShadow = {
  '': '0 4px 0 #text',
  '@dark': '0 4px 0 #shadow',
  '@hc': 'none',
};
