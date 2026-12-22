/** 'CAMP_MANAGER' -> 'Camp manager'. */
export function humanise(value: string) {
  const words = value.replaceAll('_', ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
