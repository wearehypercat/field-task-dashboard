"use client"

import * as React from "react"
import {
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  type ColumnResizeMode,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ChevronDown, Search } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { JobStatus } from "@/types/job"
import { useTableColumnWidths } from "@/hooks/use-table-column-widths"

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[]
  data: TData[]
}

export function JobsDataTable<TData, TValue>({ columns, data }: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState({})
  const [selectedStatuses, setSelectedStatuses] = React.useState<string[]>([])
  const [selectedJobTypes, setSelectedJobTypes] = React.useState<string[]>([])
  const [columnResizeMode, setColumnResizeMode] = React.useState<ColumnResizeMode>("onChange")
  const { columnWidths, updateColumnWidth } = useTableColumnWidths('jobs-table')
  const [columnSizing, setColumnSizing] = React.useState(columnWidths)

  // Sync columnSizing with saved columnWidths on mount
  React.useEffect(() => {
    setColumnSizing(columnWidths)
  }, [columnWidths])

  // Define options for multi-select components
  const statusOptions = [
    { label: "Scheduled", value: "Scheduled" },
    { label: "In-Progress", value: "In-Progress" },
    { label: "Completed", value: "Completed" },
    { label: "Cancelled", value: "Cancelled" },
    { label: "On-Hold", value: "On-Hold" },
  ]

  const jobTypeOptions = [
    { label: "Repair", value: "Repair" },
    { label: "Installation", value: "Installation" },
    { label: "Maintenance", value: "Maintenance" },
    { label: "Quote", value: "Quote" },
    { label: "Emergency", value: "Emergency" },
  ]

  // Custom filtering logic
  const filteredData = React.useMemo(() => {
    let filtered = data

    // Filter by status
    if (selectedStatuses.length > 0) {
      filtered = filtered.filter((item: any) => 
        selectedStatuses.includes(item.status)
      )
    }

    // Filter by job type
    if (selectedJobTypes.length > 0) {
      filtered = filtered.filter((item: any) => 
        selectedJobTypes.includes(item.jobType)
      )
    }

    return filtered
  }, [data, selectedStatuses, selectedJobTypes])

  const table = useReactTable({
    data: filteredData,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    enableColumnResizing: true,
    columnResizeMode,
    onColumnSizingChange: (updater) => {
      setColumnSizing((prev) => {
        const newSizing = typeof updater === 'function' ? updater(prev) : updater
        // Persist each column width to localStorage
        Object.entries(newSizing).forEach(([columnId, size]) => {
          updateColumnWidth(columnId, size as number)
        })
        return newSizing
      })
    },

    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      columnSizing,
    },
  })

  return (
    <div className="w-full">
      <div className="flex items-center gap-4 py-4">
        <div className="flex items-center gap-2 flex-1">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by customer, address, or job ID..."
            value={(table.getColumn("customerName")?.getFilterValue() as string) ?? ""}
            onChange={(event) => {
              const value = event.target.value
              // Filter multiple columns
              table.getColumn("customerName")?.setFilterValue(value)
              table.getColumn("address")?.setFilterValue(value)
              table.getColumn("id")?.setFilterValue(value)
            }}
            className="max-w-md"
          />
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="w-[200px] justify-between">
              {selectedStatuses.length === 0 ? "All Statuses" : `${selectedStatuses.length} selected`}
              <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {selectedStatuses.length > 0 && (
              <DropdownMenuCheckboxItem
                checked={false}
                onCheckedChange={() => setSelectedStatuses([])}
                className="text-red-600"
              >
                Clear All
              </DropdownMenuCheckboxItem>
            )}
            {statusOptions.map((option) => (
              <DropdownMenuCheckboxItem
                key={option.value}
                checked={selectedStatuses.includes(option.value)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSelectedStatuses([...selectedStatuses, option.value])
                  } else {
                    setSelectedStatuses(selectedStatuses.filter((s) => s !== option.value))
                  }
                }}
              >
                {option.label}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="w-[200px] justify-between">
              {selectedJobTypes.length === 0 ? "All Job Types" : `${selectedJobTypes.length} selected`}
              <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {selectedJobTypes.length > 0 && (
              <DropdownMenuCheckboxItem
                checked={false}
                onCheckedChange={() => setSelectedJobTypes([])}
                className="text-red-600"
              >
                Clear All
              </DropdownMenuCheckboxItem>
            )}
            {jobTypeOptions.map((option) => (
              <DropdownMenuCheckboxItem
                key={option.value}
                checked={selectedJobTypes.includes(option.value)}
                onCheckedChange={(checked) => {
                  if (checked) {
                    setSelectedJobTypes([...selectedJobTypes, option.value])
                  } else {
                    setSelectedJobTypes(selectedJobTypes.filter((s) => s !== option.value))
                  }
                }}
              >
                {option.label}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="ml-auto">
              Columns <ChevronDown className="ml-2 h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => {
                return (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    className="capitalize"
                    checked={column.getIsVisible()}
                    onCheckedChange={(value) => column.toggleVisibility(!!value)}
                  >
                    {column.id}
                  </DropdownMenuCheckboxItem>
                )
              })}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <div className="rounded-md border">
        <Table style={{ tableLayout: 'fixed' }}>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead 
                      key={header.id}
                      style={{ 
                        width: header.getSize(),
                        position: 'relative',
                      }}
                      className="border-r border-gray-200"
                    >
                      {header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}
                      {header.column.getCanResize() && (
                        <div
                          {...{
                            onDoubleClick: () => header.column.resetSize(),
                            onMouseDown: header.getResizeHandler(),
                            onTouchStart: header.getResizeHandler(),
                            className: `absolute top-0 right-0 h-full w-1 bg-gray-300 cursor-col-resize select-none touch-none hover:bg-blue-500 ${
                              header.column.getIsResizing() ? 'bg-blue-500' : ''
                            }`,
                          }}
                        />
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                  {row.getVisibleCells().map((cell) => (
                    <TableCell 
                      key={cell.id}
                      style={{ 
                        width: cell.column.getSize(),
                      }}
                      className="border-r border-gray-200"
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center">
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-end space-x-2 py-4">
        <div className="flex items-center gap-4">
          <div className="text-sm text-muted-foreground">
            {table.getFilteredSelectedRowModel().rows.length} of {table.getFilteredRowModel().rows.length} row(s)
            selected.
          </div>
          {table.getFilteredSelectedRowModel().rows.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                // You can add bulk actions here
                alert(`${table.getFilteredSelectedRowModel().rows.length} jobs selected`)
              }}
            >
              Bulk Actions
            </Button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
          </span>
          <Button variant="outline" size="sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            Previous
          </Button>
          <Button variant="outline" size="sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            Next
          </Button>
        </div>
      </div>
    </div>
  )
}
