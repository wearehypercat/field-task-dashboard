"use client"

import { useState } from "react"
import { createColumns } from "@/components/quotes/quotes-columns"
import { QuotesDataTable } from "@/components/quotes/quotes-data-table"
import { useApp } from "@/contexts/app-context"
import { Button } from "@/components/ui/button"
import { PlusCircle } from "lucide-react"
import Link from "next/link"

export default function QuotesPage() {
  const { quotes, deleteQuote } = useApp()
  const columns = createColumns(deleteQuote)

  return (
    <>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Quotes</h1>
          <p className="text-muted-foreground mt-1">
            View and manage all customer quotes
          </p>
        </div>
        <Link href="/dashboard/calculator">
          <Button>
            <PlusCircle className="mr-2 h-4 w-4" />
            Create Quote
          </Button>
        </Link>
      </div>
      <div className="bg-background p-6 rounded-lg shadow-soft">
        <QuotesDataTable columns={columns} data={quotes} />
      </div>
    </>
  )
}
