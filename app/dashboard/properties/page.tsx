"use client"

import { useState } from "react"
import { Building, MapPin, Wrench, Calendar, DollarSign, Plus, MoreHorizontal, FileText, Phone, User, Zap, Settings2 } from "lucide-react"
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
import { mockCustomers } from "@/data/mock-customers"
import { mockOrganizations } from "@/data/mock-organizations"
import { Property } from "@/types/property"
import { format } from "date-fns"
import { ScrollArea } from "@/components/ui/scroll-area"
import { AddPropertySimpleDialog } from "@/components/properties/add-property-simple-dialog"
import { GeneratorQuickSetup } from "@/components/properties/generator-quick-setup"
import { useApp } from "@/contexts/app-context"

export default function PropertiesPage() {
  const { properties, addProperty, updateProperty } = useApp()
  const [searchTerm, setSearchTerm] = useState("")
  const [typeFilter, setTypeFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [equipmentFilter, setEquipmentFilter] = useState<string>("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isSimpleAddDialogOpen, setIsSimpleAddDialogOpen] = useState(false)
  const [isQuickSetupOpen, setIsQuickSetupOpen] = useState(false)
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [defaultTab, setDefaultTab] = useState("details")
  const [isEditMode, setIsEditMode] = useState(false)
  const [editFormData, setEditFormData] = useState<Property | null>(null)

  const filteredProperties = properties.filter(property => {
    const matchesSearch =
      property.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      property.address.toLowerCase().includes(searchTerm.toLowerCase()) ||
      property.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      property.organizationName?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = typeFilter === "all" || property.type === typeFilter
    const matchesStatus = statusFilter === "all" || property.status === statusFilter

    let matchesEquipment = true
    if (equipmentFilter === "air-cooled") {
      // Air-cooled generators are typically smaller (< 60kW)
      matchesEquipment = property.equipment.some(eq =>
        eq.type === "Generator" &&
        (!eq.size || parseInt(eq.size) < 60)
      )
    } else if (equipmentFilter === "liquid-cooled") {
      // Liquid-cooled generators are typically larger (>= 60kW)
      matchesEquipment = property.equipment.some(eq =>
        eq.type === "Generator" &&
        eq.size &&
        parseInt(eq.size) >= 60
      )
    } else if (equipmentFilter !== "all") {
      matchesEquipment = false
    }

    return matchesSearch && matchesType && matchesStatus && matchesEquipment
  })

  const stats = {
    totalProperties: properties.length,
    activeProperties: properties.filter(p => p.status === "Active").length,
    generatorProperties: properties.filter(p => p.hasGenerator).length,
    totalEquipment: properties.reduce((sum, p) => sum + p.equipment.length, 0),
    activeJobs: properties.reduce((sum, p) => sum + p.activeJobs, 0),
    totalRevenue: properties.reduce((sum, p) => sum + p.totalRevenue, 0),
    totalServices: properties.reduce((sum, p) => sum + p.serviceHistory, 0)
  }

  const handleViewProperty = (property: Property, tab: string = "details", editMode: boolean = false) => {
    setSelectedProperty(property)
    setEditFormData(property)
    setDefaultTab(tab)
    setIsEditMode(editMode)
    setIsViewDialogOpen(true)
  }

  const handleAddProperty = async (property: Omit<Property, 'id'>) => {
    await addProperty(property)
  }

  const handleSaveEdit = async () => {
    if (!editFormData || !selectedProperty) return

    await updateProperty(selectedProperty.id, editFormData)
    setIsEditMode(false)
    setIsViewDialogOpen(false)
    setSelectedProperty(null)
    setEditFormData(null)
  }

  const handleCancelEdit = () => {
    setIsEditMode(false)
    setEditFormData(selectedProperty)
  }

  const getPropertyTypeBadgeColor = (type: string) => {
    switch (type) {
      case "Commercial": return "default"
      case "Residential": return "secondary"
      case "Industrial": return "outline"
      case "Retail": return "destructive"
      case "Office": return "default"
      default: return "outline"
    }
  }

  return (
    <div className="space-y-6 min-h-0 flex-1">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Properties</h1>
        <div className="flex gap-2">
          <Button onClick={() => setIsQuickSetupOpen(true)} className="bg-amber-600 hover:bg-amber-700">
            <Zap className="h-4 w-4 mr-2" />
            Super Quick Generator Setup
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Settings2 className="h-4 w-4 mr-2" />
                More Options
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setIsSimpleAddDialogOpen(true)}>
                <Zap className="h-4 w-4 mr-2" />
                Custom Generator Setup
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setIsAddDialogOpen(true)}>
                <Building className="h-4 w-4 mr-2" />
                Advanced Property Setup
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <div className="hidden" />
          </DialogTrigger>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>Add New Property</DialogTitle>
              <DialogDescription>
                Enter the property information and assign it to a customer or organization.
              </DialogDescription>
            </DialogHeader>
            <Tabs defaultValue="general" className="mt-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="general">General</TabsTrigger>
                <TabsTrigger value="location">Location</TabsTrigger>
                <TabsTrigger value="access">Access</TabsTrigger>
              </TabsList>
              <TabsContent value="general" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Property Name</Label>
                    <Input id="name" placeholder="Main Office" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="type">Property Type</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Residential">Residential</SelectItem>
                        <SelectItem value="Commercial">Commercial</SelectItem>
                        <SelectItem value="Industrial">Industrial</SelectItem>
                        <SelectItem value="Retail">Retail</SelectItem>
                        <SelectItem value="Office">Office</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="customer-type">Customer Type</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select customer type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="individual">Individual Customer</SelectItem>
                        <SelectItem value="organization">Organization</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customer">Customer/Organization</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select customer" />
                      </SelectTrigger>
                      <SelectContent>
                        {mockCustomers.map(customer => (
                          <SelectItem key={customer.id} value={customer.id}>
                            {customer.name}
                          </SelectItem>
                        ))}
                        {mockOrganizations.map(org => (
                          <SelectItem key={org.id} value={org.id}>
                            {org.name} (Org)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="size">Size (sq ft)</Label>
                    <Input id="size" type="number" placeholder="5000" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="floors">Floors</Label>
                    <Input id="floors" type="number" placeholder="2" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="year">Year Built</Label>
                    <Input id="year" type="number" placeholder="2010" />
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="location" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="address">Street Address</Label>
                  <Input id="address" placeholder="123 Main St" />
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
                    <Label htmlFor="primary-contact">Primary Contact Name</Label>
                    <Input id="primary-contact" placeholder="John Doe" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="primary-phone">Primary Contact Phone</Label>
                    <Input id="primary-phone" placeholder="(555) 123-4567" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="site-contact">Site Contact Name</Label>
                    <Input id="site-contact" placeholder="Jane Smith" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="site-phone">Site Contact Phone</Label>
                    <Input id="site-phone" placeholder="(555) 123-4568" />
                  </div>
                </div>
              </TabsContent>
              <TabsContent value="access" className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="access">Access Instructions</Label>
                  <Textarea 
                    id="access" 
                    placeholder="Special instructions for accessing the property..."
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="gate-code">Gate/Door Code</Label>
                    <Input id="gate-code" placeholder="1234#" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="units">Units (if multi-unit)</Label>
                    <Input id="units" type="number" placeholder="1" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="parking">Parking Instructions</Label>
                  <Textarea 
                    id="parking" 
                    placeholder="Where to park, any restrictions..."
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea 
                    id="notes" 
                    placeholder="Any other important information..."
                    rows={3}
                  />
                </div>
              </TabsContent>
            </Tabs>
            <DialogFooter className="mt-6">
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={() => setIsAddDialogOpen(false)}>
                Create Property
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Simple Property Dialog */}
        <AddPropertySimpleDialog 
          open={isSimpleAddDialogOpen}
          onOpenChange={setIsSimpleAddDialogOpen}
          onAddProperty={handleAddProperty}
        />

        {/* Quick Generator Setup */}
        <Dialog open={isQuickSetupOpen} onOpenChange={setIsQuickSetupOpen}>
          <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
            <GeneratorQuickSetup
              onCreateProperty={(property) => {
                handleAddProperty(property)
                setIsQuickSetupOpen(false)
              }}
              onCancel={() => setIsQuickSetupOpen(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-6">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Total Properties</p>
            <Building className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalProperties}</p>
          <p className="text-xs text-muted-foreground mt-1">{stats.activeProperties} active</p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Generator Properties</p>
            <Zap className="h-4 w-4 text-amber-600" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.generatorProperties}</p>
          <p className="text-xs text-muted-foreground mt-1">of {stats.totalProperties} total</p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Active Jobs</p>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.activeJobs}</p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Total Services</p>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalServices}</p>
        </Card>
        <Card className="p-6 md:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Total Revenue</p>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">${(stats.totalRevenue / 1000).toFixed(0)}K</p>
        </Card>
      </div>

      <Card>
        <div className="p-6 border-b">
          <div className="flex gap-4">
            <Input
              placeholder="Search properties..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
            <Select value={typeFilter} onValueChange={setTypeFilter}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="Residential">Residential</SelectItem>
                <SelectItem value="Commercial">Commercial</SelectItem>
                <SelectItem value="Industrial">Industrial</SelectItem>
                <SelectItem value="Retail">Retail</SelectItem>
                <SelectItem value="Office">Office</SelectItem>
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
                <SelectItem value="Under Contract">Under Contract</SelectItem>
                <SelectItem value="Pending">Pending</SelectItem>
              </SelectContent>
            </Select>
            <Select value={equipmentFilter} onValueChange={setEquipmentFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="All equipment" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Equipment</SelectItem>
                <SelectItem value="air-cooled">Air-Cooled Generators</SelectItem>
                <SelectItem value="liquid-cooled">Liquid-Cooled Generators</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Property</TableHead>
              <TableHead>Customer/Organization</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Equipment</TableHead>
              <TableHead>Last Service</TableHead>
              <TableHead>Active Jobs</TableHead>
              <TableHead>Revenue</TableHead>
              <TableHead>Status</TableHead>
              <TableHead></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredProperties.map((property) => (
              <TableRow key={property.id} className={property.hasGenerator ? "bg-amber-50/50 border-l-4 border-l-amber-500" : ""}>
                <TableCell>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{property.name}</span>
                      {property.hasGenerator && (
                        <Badge variant="secondary" className="bg-amber-100 text-amber-800 border-amber-300">
                          <Zap className="h-3 w-3 mr-1" />
                          Generator
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {property.address}, {property.city}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {property.organizationName || property.customerName || "-"}
                </TableCell>
                <TableCell>
                  <Badge variant={getPropertyTypeBadgeColor(property.type)}>
                    {property.type}
                  </Badge>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    {property.hasGenerator ? (
                      <div className="flex items-center gap-1">
                        <Zap className="h-4 w-4 text-amber-600" />
                        <span className="font-medium text-amber-700">
                          {property.equipment.find(eq => eq.type === "Generator")?.size || "Generator"}
                        </span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1">
                        <Wrench className="h-4 w-4 text-muted-foreground" />
                        {property.equipment.length}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  {property.lastServiceDate 
                    ? format(new Date(property.lastServiceDate), "MMM d, yyyy")
                    : "-"}
                </TableCell>
                <TableCell>
                  {property.activeJobs > 0 ? (
                    <Badge variant="destructive">{property.activeJobs}</Badge>
                  ) : (
                    <span className="text-muted-foreground">0</span>
                  )}
                </TableCell>
                <TableCell>${(property.totalRevenue / 1000).toFixed(1)}K</TableCell>
                <TableCell>
                  <Badge 
                    variant={
                      property.status === "Active" ? "default" :
                      property.status === "Under Contract" ? "secondary" :
                      property.status === "Pending" ? "outline" : "outline"
                    }
                  >
                    {property.status}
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
                      <DropdownMenuItem onClick={() => handleViewProperty(property, "details", false)}>
                        View Details
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleViewProperty(property, "details", true)}>
                        Edit Property
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleViewProperty(property, "equipment", false)}>
                        View Equipment
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleViewProperty(property, "details", false)}>
                        Schedule Service
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => handleViewProperty(property, "history", false)}>
                        View Service History
                      </DropdownMenuItem>
                      <DropdownMenuItem className="text-destructive" onClick={() => handleViewProperty(property, "details", false)}>
                        Deactivate Property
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
        <DialogContent className="max-w-4xl max-h-[90vh]">
          {selectedProperty && (
            <>
              <DialogHeader>
                <DialogTitle>
                  {isEditMode ? "Edit Property" : selectedProperty.name}
                </DialogTitle>
                <DialogDescription>
                  Property ID: {selectedProperty.id}
                </DialogDescription>
              </DialogHeader>
              <Tabs defaultValue={defaultTab} className="mt-4">
                <TabsList>
                  <TabsTrigger value="details">Details</TabsTrigger>
                  <TabsTrigger value="equipment">Equipment</TabsTrigger>
                  <TabsTrigger value="access">Access Info</TabsTrigger>
                  <TabsTrigger value="history">Service History</TabsTrigger>
                </TabsList>
                <TabsContent value="details" className="space-y-4">
                  {isEditMode && editFormData ? (
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <Label>Property Name</Label>
                          <Input
                            value={editFormData.name}
                            onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                          />
                        </div>
                        <div>
                          <Label>Property Type</Label>
                          <Select
                            value={editFormData.type}
                            onValueChange={(value) => setEditFormData({ ...editFormData, type: value as any })}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Residential">Residential</SelectItem>
                              <SelectItem value="Commercial">Commercial</SelectItem>
                              <SelectItem value="Industrial">Industrial</SelectItem>
                              <SelectItem value="Retail">Retail</SelectItem>
                              <SelectItem value="Office">Office</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Address</Label>
                          <Input
                            value={editFormData.address}
                            onChange={(e) => setEditFormData({ ...editFormData, address: e.target.value })}
                          />
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <Label>City</Label>
                            <Input
                              value={editFormData.city}
                              onChange={(e) => setEditFormData({ ...editFormData, city: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>State</Label>
                            <Input
                              value={editFormData.state}
                              onChange={(e) => setEditFormData({ ...editFormData, state: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>Zip Code</Label>
                            <Input
                              value={editFormData.zipCode}
                              onChange={(e) => setEditFormData({ ...editFormData, zipCode: e.target.value })}
                            />
                          </div>
                        </div>
                        <div>
                          <Label>Size (sq ft)</Label>
                          <Input
                            type="number"
                            value={editFormData.size}
                            onChange={(e) => setEditFormData({ ...editFormData, size: parseInt(e.target.value) || 0 })}
                          />
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <Label>Status</Label>
                          <Select
                            value={editFormData.status}
                            onValueChange={(value) => setEditFormData({ ...editFormData, status: value as any })}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="Active">Active</SelectItem>
                              <SelectItem value="Inactive">Inactive</SelectItem>
                              <SelectItem value="Under Contract">Under Contract</SelectItem>
                              <SelectItem value="Pending">Pending</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label>Notes</Label>
                          <Textarea
                            value={editFormData.notes || ""}
                            onChange={(e) => setEditFormData({ ...editFormData, notes: e.target.value })}
                            rows={4}
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div>
                          <Label className="text-muted-foreground">Property Type</Label>
                          <div className="mt-1">
                            <Badge variant={getPropertyTypeBadgeColor(selectedProperty.type)}>
                              {selectedProperty.type}
                            </Badge>
                          </div>
                        </div>
                        <div>
                          <Label className="text-muted-foreground">Address</Label>
                          <div className="mt-1">
                            <p>{selectedProperty.address}</p>
                            <p>{selectedProperty.city}, {selectedProperty.state} {selectedProperty.zipCode}</p>
                          </div>
                        </div>
                      <div>
                        <Label className="text-muted-foreground">Customer</Label>
                        <p className="mt-1">
                          {selectedProperty.organizationName || selectedProperty.customerName || "Not assigned"}
                        </p>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Property Details</Label>
                        <div className="mt-1 space-y-1 text-sm">
                          <p>Size: {selectedProperty.size?.toLocaleString()} sq ft</p>
                          {selectedProperty.floors && <p>Floors: {selectedProperty.floors}</p>}
                          {selectedProperty.units && <p>Units: {selectedProperty.units}</p>}
                          {selectedProperty.yearBuilt && <p>Year Built: {selectedProperty.yearBuilt}</p>}
                        </div>
                      </div>
                    </div>
                    <div className="space-y-4">
                      <div>
                        <Label className="text-muted-foreground">Status</Label>
                        <div className="mt-1">
                          <Badge 
                            variant={
                              selectedProperty.status === "Active" ? "default" :
                              selectedProperty.status === "Under Contract" ? "secondary" : "outline"
                            }
                          >
                            {selectedProperty.status}
                          </Badge>
                        </div>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Service Dates</Label>
                        <div className="mt-1 space-y-1 text-sm">
                          {selectedProperty.lastServiceDate && (
                            <p>Last Service: {format(new Date(selectedProperty.lastServiceDate), "MMM d, yyyy")}</p>
                          )}
                          {selectedProperty.nextScheduledService && (
                            <p>Next Service: {format(new Date(selectedProperty.nextScheduledService), "MMM d, yyyy")}</p>
                          )}
                        </div>
                      </div>
                      <div>
                        <Label className="text-muted-foreground">Tags</Label>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {selectedProperty.tags?.map((tag, idx) => (
                            <Badge key={idx} variant="secondary">{tag}</Badge>
                          ))}
                        </div>
                      </div>
                      {selectedProperty.notes && (
                        <div>
                          <Label className="text-muted-foreground">Notes</Label>
                          <p className="mt-1 text-sm">{selectedProperty.notes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                  )}
                  {!isEditMode && (
                  <div className="grid grid-cols-4 gap-4 pt-4 border-t">
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground">Active Jobs</p>
                      <p className="text-2xl font-bold">{selectedProperty.activeJobs}</p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground">Total Services</p>
                      <p className="text-2xl font-bold">{selectedProperty.serviceHistory}</p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground">Equipment</p>
                      <p className="text-2xl font-bold">{selectedProperty.equipment.length}</p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground">Total Revenue</p>
                      <p className="text-2xl font-bold">${(selectedProperty.totalRevenue / 1000).toFixed(0)}K</p>
                    </Card>
                  </div>
                  )}
                  {isEditMode && (
                    <div className="flex justify-end gap-2 pt-4 border-t">
                      <Button variant="outline" onClick={handleCancelEdit}>
                        Cancel
                      </Button>
                      <Button onClick={handleSaveEdit}>
                        Save Changes
                      </Button>
                    </div>
                  )}
                </TabsContent>
                <TabsContent value="equipment" className="space-y-4">
                  <ScrollArea className="h-[400px]">
                    <div className="space-y-4">
                      {selectedProperty.equipment.map((equip) => (
                        <Card key={equip.id} className={`p-4 ${equip.type === "Generator" ? "border-amber-200 bg-amber-50/50" : ""}`}>
                          <div className="flex justify-between items-start">
                            <div className="space-y-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  {equip.type === "Generator" && <Zap className="h-4 w-4 text-amber-600" />}
                                  <h4 className="font-medium">{equip.type}</h4>
                                  {equip.size && (
                                    <Badge variant="outline" className="text-xs">
                                      {equip.size}
                                    </Badge>
                                  )}
                                  {equip.fuelType && (
                                    <Badge variant="secondary" className="text-xs">
                                      {equip.fuelType}
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground">
                                  {equip.brand} - {equip.model}
                                </p>
                              </div>
                              {equip.serialNumber && (
                                <p className="text-sm">Serial: {equip.serialNumber}</p>
                              )}
                              <div className="text-sm space-y-1">
                                {equip.installDate && (
                                  <p>Installed: {format(new Date(equip.installDate), "MMM d, yyyy")}</p>
                                )}
                                {equip.warrantyExpiration && (
                                  <p>Warranty expires: {format(new Date(equip.warrantyExpiration), "MMM d, yyyy")}</p>
                                )}
                                {equip.lastServiceDate && (
                                  <p>Last serviced: {format(new Date(equip.lastServiceDate), "MMM d, yyyy")}</p>
                                )}
                              </div>
                              {equip.notes && (
                                <p className="text-sm text-muted-foreground">{equip.notes}</p>
                              )}
                            </div>
                            <Button variant="outline" size="sm">
                              Service History
                            </Button>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </ScrollArea>
                </TabsContent>
                <TabsContent value="access" className="space-y-4">
                  <div className="space-y-4">
                    <div>
                      <Label className="text-muted-foreground">Primary Contact</Label>
                      {selectedProperty.primaryContactName ? (
                        <div className="mt-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            {selectedProperty.primaryContactName}
                          </div>
                          {selectedProperty.primaryContactPhone && (
                            <div className="flex items-center gap-2">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                              {selectedProperty.primaryContactPhone}
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="mt-1 text-muted-foreground">Not specified</p>
                      )}
                    </div>
                    <div>
                      <Label className="text-muted-foreground">Site Contact</Label>
                      {selectedProperty.siteContactName ? (
                        <div className="mt-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            {selectedProperty.siteContactName}
                          </div>
                          {selectedProperty.siteContactPhone && (
                            <div className="flex items-center gap-2">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                              {selectedProperty.siteContactPhone}
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="mt-1 text-muted-foreground">Not specified</p>
                      )}
                    </div>
                    {selectedProperty.accessInstructions && (
                      <div>
                        <Label className="text-muted-foreground">Access Instructions</Label>
                        <p className="mt-1">{selectedProperty.accessInstructions}</p>
                      </div>
                    )}
                    {selectedProperty.gateCode && (
                      <div>
                        <Label className="text-muted-foreground">Gate/Door Code</Label>
                        <p className="mt-1 font-mono">{selectedProperty.gateCode}</p>
                      </div>
                    )}
                    {selectedProperty.parkingInstructions && (
                      <div>
                        <Label className="text-muted-foreground">Parking Instructions</Label>
                        <p className="mt-1">{selectedProperty.parkingInstructions}</p>
                      </div>
                    )}
                  </div>
                </TabsContent>
                <TabsContent value="history" className="space-y-4">
                  <p className="text-muted-foreground">Service history will be displayed here.</p>
                </TabsContent>
              </Tabs>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}