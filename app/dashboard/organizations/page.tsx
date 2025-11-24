"use client"

import { useState } from "react"
import { Building2, DollarSign, FileText, MapPin, Plus, MoreHorizontal, Globe, Phone, Mail, CreditCard } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { mockOrganizations } from "@/data/mock-organizations"
import { Organization } from "@/types/organization"
import { format } from "date-fns"

export default function OrganizationsPage() {
  const [organizations, setOrganizations] = useState(mockOrganizations)
  const [searchTerm, setSearchTerm] = useState("")
  const [industryFilter, setIndustryFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)

  const filteredOrganizations = organizations.filter(org => {
    const matchesSearch = 
      org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.primaryContactName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesIndustry = industryFilter === "all" || org.industry === industryFilter
    const matchesStatus = statusFilter === "all" || org.status === statusFilter
    
    return matchesSearch && matchesIndustry && matchesStatus
  })

  const stats = {
    totalOrganizations: organizations.length,
    activeOrganizations: organizations.filter(o => o.status === "Active").length,
    totalRevenue: organizations.reduce((sum, o) => sum + o.totalRevenue, 0),
    outstandingBalance: organizations.reduce((sum, o) => sum + o.outstandingBalance, 0),
    totalProperties: organizations.reduce((sum, o) => sum + o.totalProperties, 0),
    totalContracts: organizations.reduce((sum, o) => sum + o.activeContracts, 0)
  }

  const handleViewOrganization = (org: Organization) => {
    setSelectedOrg(org)
    setIsViewDialogOpen(true)
  }

  const industries = Array.from(new Set(organizations.map(org => org.industry))).sort()

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Organizations</h1>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Organization
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Add New Organization</DialogTitle>
              <DialogDescription>
                Enter the organization's business information.
              </DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="general" className="mt-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="general">General</TabsTrigger>
                <TabsTrigger value="billing">Billing</TabsTrigger>
                <TabsTrigger value="contacts">Contacts</TabsTrigger>
              </TabsList>
              <TabsContent value="general" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Organization Name</Label>
                    <Input id="name" placeholder="Acme Corporation" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="industry">Industry</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select industry" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Manufacturing">Manufacturing</SelectItem>
                        <SelectItem value="Technology">Technology</SelectItem>
                        <SelectItem value="Healthcare">Healthcare</SelectItem>
                        <SelectItem value="Retail">Retail</SelectItem>
                        <SelectItem value="Education">Education</SelectItem>
                        <SelectItem value="Other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="website">Website</Label>
                    <Input id="website" placeholder="www.example.com" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input id="phone" placeholder="(555) 123-4567" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" placeholder="contact@example.com" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea id="notes" placeholder="Additional information..." />
                </div>
              </TabsContent>
              <TabsContent value="billing" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="billing-address">Billing Address</Label>
                  <Input id="billing-address" placeholder="123 Business St" />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="city">City</Label>
                    <Input id="city" placeholder="Dallas" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="state">State</Label>
                    <Input id="state" placeholder="TX" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="zip">Zip Code</Label>
                    <Input id="zip" placeholder="75201" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="tax-id">Tax ID</Label>
                    <Input id="tax-id" placeholder="12-3456789" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="credit-limit">Credit Limit</Label>
                    <Input id="credit-limit" type="number" placeholder="50000" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="payment-terms">Payment Terms</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select terms" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Net 15">Net 15</SelectItem>
                        <SelectItem value="Net 30">Net 30</SelectItem>
                        <SelectItem value="Net 45">Net 45</SelectItem>
                        <SelectItem value="Net 60">Net 60</SelectItem>
                        <SelectItem value="Due on Receipt">Due on Receipt</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="payment-method">Preferred Payment Method</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select method" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Check">Check</SelectItem>
                        <SelectItem value="ACH">ACH</SelectItem>
                        <SelectItem value="Credit Card">Credit Card</SelectItem>
                        <SelectItem value="Wire Transfer">Wire Transfer</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="contacts" className="space-y-4">
                <div className="space-y-4 border-b pb-4">
                  <h4 className="font-medium">Primary Contact</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="primary-name">Name</Label>
                      <Input id="primary-name" placeholder="John Doe" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="primary-phone">Phone</Label>
                      <Input id="primary-phone" placeholder="(555) 123-4567" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="primary-email">Email</Label>
                    <Input id="primary-email" type="email" placeholder="john@example.com" />
                  </div>
                </div>
                <div className="space-y-4">
                  <h4 className="font-medium">Secondary Contact (Optional)</h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="secondary-name">Name</Label>
                      <Input id="secondary-name" placeholder="Jane Smith" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="secondary-phone">Phone</Label>
                      <Input id="secondary-phone" placeholder="(555) 123-4568" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="secondary-email">Email</Label>
                    <Input id="secondary-email" type="email" placeholder="jane@example.com" />
                  </div>
                </div>
              </TabsContent>
            </Tabs>
            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setIsAddDialogOpen(false)}>
                Create Organization
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Total Orgs</p>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalOrganizations}</p>
          <p className="text-xs text-muted-foreground mt-1">{stats.activeOrganizations} active</p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">${(stats.totalRevenue / 1000).toFixed(0)}K</p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Outstanding</p>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2 text-orange-600">
            ${(stats.outstandingBalance / 1000).toFixed(0)}K
          </p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Properties</p>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalProperties}</p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Contracts</p>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalContracts}</p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Avg Revenue</p>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">
            ${Math.round(stats.totalRevenue / stats.activeOrganizations / 1000)}K
          </p>
        </Card>
      </div>

      <Card>
        <div className="p-6 border-b">
          <div className="flex gap-4">
            <Input
              placeholder="Search organizations..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
            <Select value={industryFilter} onValueChange={setIndustryFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All industries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All industries</SelectItem>
                {industries.map(industry => (
                  <SelectItem key={industry} value={industry}>{industry}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All status</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Organization</TableHead>
              <TableHead>Industry</TableHead>
              <TableHead>Primary Contact</TableHead>
              <TableHead>Properties</TableHead>
              <TableHead>Revenue</TableHead>
              <TableHead>Outstanding</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredOrganizations.map((org) => (
              <TableRow key={org.id}>
                <TableCell>
                  <div>
                    <div className="font-medium">{org.name}</div>
                    <div className="text-sm text-muted-foreground flex items-center gap-2">
                      {org.website && (
                        <>
                          <Globe className="h-3 w-3" />
                          {org.website}
                        </>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell>{org.industry}</TableCell>
                <TableCell>
                  <div>
                    <div className="font-medium">{org.primaryContactName}</div>
                    <div className="text-sm text-muted-foreground">{org.primaryContactEmail}</div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-muted-foreground" />
                    {org.totalProperties}
                  </div>
                </TableCell>
                <TableCell>${(org.totalRevenue / 1000).toFixed(0)}K</TableCell>
                <TableCell>
                  {org.outstandingBalance > 0 ? (
                    <span className="text-orange-600">
                      ${(org.outstandingBalance / 1000).toFixed(0)}K
                    </span>
                  ) : (
                    <span className="text-green-600">$0</span>
                  )}
                </TableCell>
                <TableCell>
                  <Badge 
                    variant={
                      org.status === "Active" ? "default" :
                      org.status === "Pending" ? "secondary" : "outline"
                    }
                  >
                    {org.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuLabel>Actions</DropdownMenuLabel>
                      <DropdownMenuItem onClick={() => handleViewOrganization(org)}>
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem>Edit Organization</DropdownMenuItem>
                      <DropdownMenuItem>View Properties</DropdownMenuItem>
                      <DropdownMenuItem>View Contracts</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem>Send Statement</DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive">
                        Deactivate
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-3xl">
          {selectedOrg && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedOrg.name}</DialogTitle>
                <DialogDescription>
                  Account #{selectedOrg.accountNumber || `ORG-${selectedOrg.id}`}
                </DialogDescription>
              </DialogHeader>
              <Tabs defaultValue="overview" className="mt-4">
                <TabsList>
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="billing">Billing</TabsTrigger>
                  <TabsTrigger value="contacts">Contacts</TabsTrigger>
                </TabsList>
                <TabsContent value="overview" className="space-y-4">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <Label className="text-muted-foreground">Industry</Label>
                        <p className="mt-1">{selectedOrg.industry}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Status</Label>
                        <div className="mt-1">
                          <Badge 
                            variant={
                              selectedOrg.status === "Active" ? "default" :
                              selectedOrg.status === "Pending" ? "secondary" : "outline"
                            }
                          >
                            {selectedOrg.status}
                          </Badge>
                        </div>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Contact</Label>
                        <div className="space-y-1 mt-1">
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            {selectedOrg.phone}
                          </div>
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            {selectedOrg.email}
                          </div>
                          {selectedOrg.website && (
                            <div className="flex items-center gap-2">
                              <Globe className="h-4 w-4 text-muted-foreground" />
                              {selectedOrg.website}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <Label className="text-muted-foreground">Member Since</Label>
                        <p className="mt-1">{format(new Date(selectedOrg.createdAt), "MMMM d, yyyy")}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Tags</Label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedOrg.tags?.map((tag, idx) => (
                            <Badge key={idx} variant="secondary">{tag}</Badge>
                          ))}
                        </div>
                      </div>
                      {selectedOrg.notes && (
                        <div>
                          <Label className="text-muted-foreground">Notes</Label>
                          <p className="mt-1 text-sm">{selectedOrg.notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="grid grid-cols-4 gap-4 pt-4 border-t">
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground">Properties</p>
                      <p className="text-2xl font-bold">{selectedOrg.totalProperties}</p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground">Employees</p>
                      <p className="text-2xl font-bold">{selectedOrg.totalEmployees}</p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground">Contracts</p>
                      <p className="text-2xl font-bold">{selectedOrg.activeContracts}</p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground">Total Revenue</p>
                      <p className="text-2xl font-bold">${(selectedOrg.totalRevenue / 1000).toFixed(0)}K</p>
                    </Card>
                  </div>
                </TabsContent>
                <TabsContent value="billing" className="space-y-4">
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div>
                        <Label className="text-muted-foreground">Billing Address</Label>
                        <div className="mt-1">
                          <p>{selectedOrg.billingAddress}</p>
                          <p>{selectedOrg.billingCity}, {selectedOrg.billingState} {selectedOrg.billingZipCode}</p>
                        </div>
                      </div>
                      {selectedOrg.taxId && (
                        <div>
                          <Label className="text-muted-foreground">Tax ID</Label>
                          <p className="mt-1">{selectedOrg.taxId}</p>
                        </div>
                      )}
                    </div>
                    <div className="space-y-4">
                      <div>
                        <Label className="text-muted-foreground">Payment Terms</Label>
                        <p className="mt-1">{selectedOrg.paymentTerms}</p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Preferred Payment Method</Label>
                        <p className="mt-1">{selectedOrg.preferredPaymentMethod}</p>
                      </div>
                      {selectedOrg.creditLimit && (
                        <div>
                          <Label className="text-muted-foreground">Credit Limit</Label>
                          <p className="mt-1">${selectedOrg.creditLimit.toLocaleString()}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="pt-4 border-t">
                    <Label className="text-muted-foreground">Outstanding Balance</Label>
                    <p className={`text-2xl font-bold mt-1 ${selectedOrg.outstandingBalance > 0 ? 'text-orange-600' : 'text-green-600'}`}>
                      ${selectedOrg.outstandingBalance.toLocaleString()}
                    </p>
                  </div>
                </TabsContent>
                <TabsContent value="contacts" className="space-y-4">
                  <div className="space-y-4">
                    <div className="p-4 border rounded-lg">
                      <h4 className="font-medium mb-2">Primary Contact</h4>
                      <div className="space-y-1">
                        <p className="font-medium">{selectedOrg.primaryContactName}</p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="h-3 w-3" />
                          {selectedOrg.primaryContactEmail}
                        </div>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Phone className="h-3 w-3" />
                          {selectedOrg.primaryContactPhone}
                        </div>
                      </div>
                    </div>
                    {selectedOrg.secondaryContactName && (
                      <div className="p-4 border rounded-lg">
                        <h4 className="font-medium mb-2">Secondary Contact</h4>
                        <div className="space-y-1">
                          <p className="font-medium">{selectedOrg.secondaryContactName}</p>
                          {selectedOrg.secondaryContactEmail && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Mail className="h-3 w-3" />
                              {selectedOrg.secondaryContactEmail}
                            </div>
                          )}
                          {selectedOrg.secondaryContactPhone && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <Phone className="h-3 w-3" />
                              {selectedOrg.secondaryContactPhone}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </TabsContent>
              </Tabs>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}