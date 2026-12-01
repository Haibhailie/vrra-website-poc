export function optional<T extends HTMLElement = HTMLElement>(
  selector: string,
): T | null {
  return document.querySelector<T>(selector);
}
export function required<T extends HTMLElement = HTMLElement>(
  selector: string,
): T {
  const element = optional<T>(selector);
  if (!element) throw new Error(`Missing UI element: ${selector}`);
  return element;
}
