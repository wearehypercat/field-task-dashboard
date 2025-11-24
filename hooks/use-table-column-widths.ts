import { useEffect, useState } from 'react'

interface ColumnWidths {
  [columnId: string]: number
}

export function useTableColumnWidths(tableId: string, defaultWidths?: ColumnWidths) {
  const [columnWidths, setColumnWidths] = useState<ColumnWidths>(() => {
    if (typeof window === 'undefined') return defaultWidths || {}

    const savedWidths = localStorage.getItem(`table-widths-${tableId}`)
    if (savedWidths) {
      try {
        return JSON.parse(savedWidths)
      } catch {
        return defaultWidths || {}
      }
    }
    return defaultWidths || {}
  })

  const updateColumnWidth = (columnId: string, width: number) => {
    setColumnWidths(prev => {
      const newWidths = { ...prev, [columnId]: width }
      localStorage.setItem(`table-widths-${tableId}`, JSON.stringify(newWidths))
      return newWidths
    })
  }

  const resetColumnWidths = () => {
    localStorage.removeItem(`table-widths-${tableId}`)
    setColumnWidths(defaultWidths || {})
  }

  return {
    columnWidths,
    updateColumnWidth,
    resetColumnWidths
  }
}