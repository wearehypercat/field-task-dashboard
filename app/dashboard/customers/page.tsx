"use client"

import { useState } from "react"
import { useApp } from "@/contexts/app-context"
import { useAuth } from "@/contexts/auth-context"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Search, Edit2, Trash2, Building, User, MapPin, Phone, Mail, MoreHorizontal, Calendar, FileText, Settings, RefreshCw } from "lucide-react"
import { AddCustomerDialog } from "@/components/customers/add-customer-dialog"
import { EditCustomerDialog } from "@/components/customers/edit-customer-dialog"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export default function CustomersPage() {
  const { customers, deleteCustomer } = useApp()
  const { currentUser, currentOrganization, isLoading: authLoading } = useAuth()
  const [searchQuery, setSearchQuery] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<any>(null)
  const [deletingCustomerId, setDeletingCustomerId] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("all-customers")
  const [isSyncing, setIsSyncing] = useState(false)

  const filteredCustomers = customers.filter(customer => 
    customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    customer.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    customer.address.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleDelete = () => {
    if (deletingCustomerId) {
      deleteCustomer(deletingCustomerId)
      setDeletingCustomerId(null)
    }
  }

  const handleSyncFromHighLevel = async () => {
    // Don't show error if auth is still loading
    if (authLoading) {
      toast.info("Please wait, authenticating...")
      return
    }

    if (!currentUser || !currentOrganization) {
      console.log('[Customers] Auth state:', { currentUser, currentOrganization, authLoading })
      toast.error("Please log in to sync contacts")
      return
    }

    setIsSyncing(true)
    try {
      // Use the auto-sync endpoint which automatically fetches the OAuth session
      const response = await fetch('/api/crm/sync/auto', {
        method: 'POST',
      })

      if (!response.ok) {
        const errorData = await response.json()
        if (errorData.needsAuth) {
          toast.error("Your HighLevel session has expired. Please reconnect your account.")
        } else {
          throw new Error(errorData.error || 'Sync failed')
        }
        return
      }

      const result = await response.json()

      // Show success message with sync summary
      const summary = result.summary || {}
      const totalSynced = (summary.contacts || 0) + (summary.opportunities || 0)
      toast.success(
        `Successfully synced ${summary.contacts || 0} contacts and ${summary.opportunities || 0} opportunities from HighLevel`
      )

      // Refresh customers list
      window.location.reload()
    } catch (error) {
      console.error('Error syncing:', error)
      toast.error('Failed to sync from HighLevel')
    } finally {
      setIsSyncing(false)
    }
  }

  return (
    <>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Customers</h1>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="all-customers">All Customers</TabsTrigger>
            <TabsTrigger value="new-customer">New Customer</TabsTrigger>
          </TabsList>

          <TabsContent value="all-customers" className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Search className="h-5 w-5 text-muted-foreground" />
                <Input
                  placeholder="Search customers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="max-w-sm"
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleSyncFromHighLevel}
                  disabled={isSyncing}
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${isSyncing ? 'animate-spin' : ''}`} />
                  Sync from HighLevel
                </Button>
                <Button onClick={() => setActiveTab("new-customer")}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Customer
                </Button>
              </div>
            </div>

            <Card>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Contact Info</TableHead>
                    <TableHead>Address</TableHead>
                    <TableHead>Notes</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCustomers.map((customer) => (
                    <TableRow key={customer.id}>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          {customer.type === 'Residential' ? (
                            <User className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Building className="h-4 w-4 text-muted-foreground" />
                          )}
                          <div>
                            <div className="font-medium">{customer.name}</div>
                            <div className="text-sm text-muted-foreground">ID: {customer.id}</div>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={customer.type === 'Residential' ? 'default' : 'secondary'}>
                          {customer.type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <div className="flex items-center space-x-2 text-sm">
                            <Phone className="h-3 w-3 text-muted-foreground" />
                            <span>{customer.phone}</span>
                          </div>
                          <div className="flex items-center space-x-2 text-sm">
                            <Mail className="h-3 w-3 text-muted-foreground" />
                            <span>{customer.email}</span>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2 text-sm">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          <span>{customer.address}</span>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-xs">
                        {customer.notes && (
                          <p className="text-sm text-muted-foreground truncate" title={customer.notes}>
                            {customer.notes}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setEditingCustomer(customer)}>
                              <Edit2 className="h-4 w-4 mr-2" />
                              Edit Customer
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => {
                              // Navigate to customer's properties
                              window.location.href = `/dashboard/properties?customer=${customer.id}`
                            }}>
                              <Building className="h-4 w-4 mr-2" />
                              View Properties
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => {
                              // Navigate to customer's jobs
                              window.location.href = `/dashboard/jobs?customer=${customer.id}`
                            }}>
                              <Calendar className="h-4 w-4 mr-2" />
                              View Jobs
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => {
                              // Navigate to create new job for customer
                              window.location.href = `/dashboard/jobs/new?customer=${customer.id}`
                            }}>
                              <Plus className="h-4 w-4 mr-2" />
                              Schedule Service
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => {
                              // View service history
                              alert(`Service history for ${customer.name} would be displayed here.`)
                            }}>
                              <FileText className="h-4 w-4 mr-2" />
                              Service History
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => {
                              // Customer preferences
                              alert(`Customer preferences for ${customer.name} would be displayed here.`)
                            }}>
                              <Settings className="h-4 w-4 mr-2" />
                              Preferences
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => setDeletingCustomerId(customer.id)}
                              className="text-destructive"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete Customer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>

            {filteredCustomers.length === 0 && (
              <div className="text-center py-10">
                <p className="text-muted-foreground">No customers found</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="new-customer" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Add New Customer</CardTitle>
                <CardDescription>
                  Create a new customer profile with their contact information and details.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Button
                    onClick={() => setIsAddDialogOpen(true)}
                    size="lg"
                    className="h-12 px-8"
                  >
                    <Plus className="h-5 w-5 mr-2" />
                    Create New Customer
                  </Button>
                  <p className="text-sm text-muted-foreground mt-4">
                    Fill out the customer information form to add them to your database.
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <AddCustomerDialog 
        open={isAddDialogOpen} 
        onOpenChange={setIsAddDialogOpen} 
      />

      {editingCustomer && (
        <EditCustomerDialog
          customer={editingCustomer}
          open={!!editingCustomer}
          onOpenChange={(open) => !open && setEditingCustomer(null)}
        />
      )}

      <AlertDialog open={!!deletingCustomerId} onOpenChange={(open) => !open && setDeletingCustomerId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete this customer and all associated properties.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}