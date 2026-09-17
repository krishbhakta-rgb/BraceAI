/** "pancakes with blueberries & syrup" → "Pancakes with blueberries & syrup". Brand casing is kept. */
export function displayName(name: string): string {
  if (!name) return name;
  return name[0]!.toUpperCase() + name.slice(1);
}
