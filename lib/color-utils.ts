/**
 * Color utilities for auto-assigning colors to users/technicians
 */

// Predefined color palette for technicians (vibrant, distinguishable colors)
export const TECHNICIAN_COLORS = [
  '#8b5cf6', // Purple
  '#ec4899', // Pink
  '#6366f1', // Indigo
  '#14b8a6', // Teal
  '#f59e0b', // Amber
  '#ef4444', // Red
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#f97316', // Orange
  '#06b6d4', // Cyan
  '#8b5cf6', // Violet
  '#ec4899', // Fuchsia
  '#84cc16', // Lime
  '#eab308', // Yellow
  '#a855f7', // Purple (alt)
  '#e11d48', // Rose
  '#0ea5e9', // Sky
  '#059669', // Green
  '#d946ef', // Magenta
  '#7c3aed', // Violet (alt)
]

/**
 * Convert hex color to Tailwind bg class
 */
export function hexToTailwindBg(hex: string): string {
  const colorMap: Record<string, string> = {
    '#8b5cf6': 'bg-purple-500',
    '#ec4899': 'bg-pink-500',
    '#6366f1': 'bg-indigo-500',
    '#14b8a6': 'bg-teal-500',
    '#f59e0b': 'bg-amber-500',
    '#ef4444': 'bg-red-500',
    '#10b981': 'bg-emerald-500',
    '#3b82f6': 'bg-blue-500',
    '#f97316': 'bg-orange-500',
    '#06b6d4': 'bg-cyan-500',
    '#84cc16': 'bg-lime-500',
    '#eab308': 'bg-yellow-500',
    '#a855f7': 'bg-purple-600',
    '#e11d48': 'bg-rose-500',
    '#0ea5e9': 'bg-sky-500',
    '#059669': 'bg-green-600',
    '#d946ef': 'bg-fuchsia-500',
    '#7c3aed': 'bg-violet-600',
  }

  return colorMap[hex] || 'bg-gray-500'
}

/**
 * Get next available color from palette
 * Uses existing colors to avoid duplicates when possible
 */
export function getNextColor(existingColors: string[]): string {
  // Find first color not in use
  for (const color of TECHNICIAN_COLORS) {
    if (!existingColors.includes(color)) {
      return color
    }
  }

  // If all colors are used, return a random one from the palette
  return TECHNICIAN_COLORS[Math.floor(Math.random() * TECHNICIAN_COLORS.length)]
}

/**
 * Auto-assign color to a technician based on their index
 */
export function autoAssignColor(index: number): string {
  return TECHNICIAN_COLORS[index % TECHNICIAN_COLORS.length]
}

/**
 * Get color for technician by name (fallback for hardcoded names)
 */
export function getColorByName(name: string): string {
  const nameToColor: Record<string, string> = {
    'Mike Johnson': '#8b5cf6',
    'Sarah Williams': '#ec4899',
    'Tom Wilson': '#6366f1',
    'Lisa Chen': '#14b8a6',
    'Unassigned': '#9ca3af',
  }

  return nameToColor[name] || '#9ca3af'
}
