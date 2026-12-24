/**
 * Matches any message text containing the word "cheese", case-insensitively.
 * Also matches "cheeses", "Cheese!", "mac and cheese", etc.
 */
const CHEESE_PATTERN = /cheese/i;

/** Returns true when the given message text mentions cheese. */
export function isCheesy(text: string | undefined): boolean {
  return typeof text === "string" && CHEESE_PATTERN.test(text);
}
