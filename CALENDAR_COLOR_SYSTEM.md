# Calendar Color System for Technicians

## Overview
The calendar now displays jobs with colors based on the assigned technician. Each technician has a unique color that can be set automatically or customized in settings.

## Features Implemented

### 1. ✅ Color Assignment System
- **Auto-assignment**: Technicians automatically get assigned colors from a predefined palette
- **20 distinct colors**: Vibrant, easily distinguishable colors for better visibility
- **Smart assignment**: Avoids duplicate colors when possible

### 2. ✅ Calendar Integration
- **Dynamic coloring**: Calendar events display in technician's color
- **Real-time updates**: Color changes in settings immediately reflect on calendar
- **Fallback handling**: Unassigned jobs show in gray (#9ca3af)

### 3. ✅ Settings Page
- **Color picker**: Visual color selector in Technicians settings
- **Easy customization**: Click to select from predefined palette
- **Auto-save**: Changes persist to localStorage
- **Visual feedback**: Selected color highlighted with border

## Files Modified/Created

### Created Files:
- `/lib/color-utils.ts` - Color palette and utility functions

### Modified Files:
- `/data/mock-settings.ts` - Added colors to mock technicians
- `/app/dashboard/calendar/page.tsx` - Updated to use technician colors
- `/components/settings/technicians-settings.tsx` - Updated to use shared color palette

## Color Palette

```typescript
const TECHNICIAN_COLORS = [
  '#8b5cf6',  // Purple
  '#ec4899',  // Pink
  '#6366f1',  // Indigo
  '#14b8a6',  // Teal
  '#f59e0b',  // Amber
  '#ef4444',  // Red
  '#10b981',  // Emerald
  '#3b82f6',  // Blue
  '#f97316',  // Orange
  '#06b6d4',  // Cyan
  '#84cc16',  // Lime
  '#eab308',  // Yellow
  '#a855f7',  // Purple (alt)
  '#e11d48',  // Rose
  '#0ea5e9',  // Sky
  '#059669',  // Green
  '#d946ef',  // Magenta
  '#7c3aed',  // Violet (alt)
]
```

## How It Works

### Calendar Display
1. Job is assigned to a technician
2. Calendar looks up technician's color from data
3. Event renders with that background color
4. If no technician assigned, uses gray fallback

### Settings Customization
1. Go to Settings → Technicians
2. Add or edit a technician
3. Select from color palette
4. Color saves automatically
5. Calendar updates immediately

### Auto-Assignment
```typescript
// New technician gets next available color
const nextColor = getNextColor(existingColors)

// Or based on index
const autoColor = autoAssignColor(technicianIndex)
```

## Usage Examples

### In Calendar
```typescript
// Event component automatically uses technician color
const technician = technicians.find(t => t.name === job.assignedTech)
const techColor = technician?.color || '#9ca3af'

<div style={{ backgroundColor: techColor }}>
  {/* Event content */}
</div>
```

### In Settings
```typescript
// Color picker in technician form
{technicianColors.map(color => (
  <button
    style={{ backgroundColor: color }}
    onClick={() => setFormData({ ...formData, color })}
  />
))}
```

## Database Schema

### Technician Type
```typescript
interface Technician {
  id: string
  name: string
  email?: string
  phone?: string
  teamId?: string
  skills?: string[]
  color?: string  // Hex color code
  isActive: boolean
}
```

## Benefits

1. **Visual Clarity**: Quick identification of which technician is assigned
2. **Team Coordination**: Easy to see workload distribution
3. **Customizable**: Users can set colors that work for their team
4. **Persistent**: Colors save and load automatically
5. **Scalable**: Supports up to 20 unique colors (repeats after that)

## Future Enhancements

Potential improvements:
- [ ] Add custom color picker (beyond palette)
- [ ] Team-based color schemes
- [ ] Color accessibility mode (high contrast)
- [ ] Export/import color settings
- [ ] Color-coded reports and analytics
