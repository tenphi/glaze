/**
 * The one error class Glaze throws.
 *
 * Every error Glaze raises for bad input or an impossible request is a
 * `GlazeError`, so a caller can tell it from a bug in its own code with
 * `instanceof` instead of matching the message. It extends `Error`, so
 * existing `catch` blocks and `toThrow()` checks keep working. Leaf module:
 * it depends on nothing, so every other module can import it.
 */

/**
 * Thrown for invalid input (an unparsable color, an out-of-range option, a
 * missing reference) and for requests Glaze can't fulfil (a format an
 * exporter doesn't emit, a snapshot from an unsupported version).
 *
 * `name` is `'GlazeError'`, for a check that must work across two copies of
 * the package (where `instanceof` can't).
 *
 * @example
 * ```ts
 * try {
 *   glaze.color(userInput);
 * } catch (error) {
 *   if (!(error instanceof GlazeError)) throw error;
 *   // bad input: show a message instead
 * }
 * ```
 */
export class GlazeError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'GlazeError';
  }
}
