"use client"

import type { ColumnDef } from "@tanstack/react-table"
import type { Quote, QuoteStatus } from "@/types/quote"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ArrowUpDown, MoreHorizontal, Eye, Mail, Download, Wrench } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { cn } from "@/lib/utils"
import Link from "next/link"

const statusColors: Record<QuoteStatus, string> = {
  Draft: "bg-gray-100 text-gray-800 border-gray-200",
  Sent: "bg-blue-100 text-blue-800 border-blue-200",
  Accepted: "bg-green-100 text-green-800 border-green-200",
  Declined: "bg-red-100 text-red-800 border-red-200",
  Expired: "bg-orange-100 text-orange-800 border-orange-200",
  Converted: "bg-purple-100 text-purple-800 border-purple-200",
}

// Actions cell component
function ActionsCell({ quote, deleteQuote }: { quote: Quote; deleteQuote: (id: string) => Promise<void> }) {
  const handleDelete = async () => {
    if (confirm('Are you sure you want to delete this quote?')) {
      await deleteQuote(quote.id)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-8 w-8 p-0">
          <span className="sr-only">Open menu</span>
          <MoreHorizontal className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Actions</DropdownMenuLabel>
        <DropdownMenuItem onClick={() => navigator.clipboard.writeText(quote.quoteNumber)}>
          Copy Quote Number
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <Eye className="h-4 w-4 mr-2" />
          View Details
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Mail className="h-4 w-4 mr-2" />
          Email to Customer
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Download className="h-4 w-4 mr-2" />
          Download PDF
        </DropdownMenuItem>
        {quote.status !== 'Converted' && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem>
              <Wrench className="h-4 w-4 mr-2" />
              Convert to Job
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem className="text-red-600" onClick={handleDelete}>
          Delete Quote
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export const createColumns = (deleteQuote: (id: string) => Promise<void>): ColumnDef<Quote>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "quoteNumber",
    header: "Quote #",
    size: 120,
    cell: ({ row }) => {
      const quoteNumber = row.getValue("quoteNumber") as string
      return (
        <span className="font-medium text-primary text-sm">
          {quoteNumber}
        </span>
      )
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    size: 120,
    cell: ({ row }) => {
      const status = row.getValue("status") as QuoteStatus
      return (
        <Badge variant="outline" className={cn("text-xs font-medium", statusColors[status])}>
          {status}
        </Badge>
      )
    },
  },
  {
    accessorKey: "customerName",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Customer
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const customerName = row.getValue("customerName") as string
      return <span className="text-sm">{customerName || "N/A"}</span>
    },
  },
  {
    accessorKey: "propertyAddress",
    header: "Property",
    size: 250,
    cell: ({ row }) => {
      const address = row.getValue("propertyAddress") as string
      return (
        <div className="max-w-[250px]">
          <span className="text-sm" title={address}>
            {address || "N/A"}
          </span>
        </div>
      )
    },
  },
  {
    accessorKey: "total",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Total
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const total = row.getValue("total") as number
      return <span className="text-sm font-semibold">${total.toFixed(2)}</span>
    },
  },
  {
    accessorKey: "createdAt",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Created
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const date = row.getValue("createdAt") as string
      return <span className="text-sm">{new Date(date).toLocaleDateString()}</span>
    },
  },
  {
    accessorKey: "validUntil",
    header: "Valid Until",
    cell: ({ row }) => {
      const date = row.getValue("validUntil") as string
      if (!date) return <span className="text-sm text-muted-foreground">-</span>

      const validDate = new Date(date)
      const isExpired = validDate < new Date()

      return (
        <span className={cn("text-sm", isExpired && "text-red-600")}>
          {validDate.toLocaleDateString()}
        </span>
      )
    },
  },
  {
    id: "actions",
    cell: ({ row }) => <ActionsCell quote={row.original} deleteQuote={deleteQuote} />,
  },
]
