// Tiny helper to join CSS class names, ignoring falsy values.
//   cx(styles.button, isActive && styles.active)
export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
