"use client"

import { useState, useEffect } from "react"
import { DollarSign, Package, Plus, Search, MoreHorizontal, TrendingUp, Tag, FileText, Percent, AlertTriangle, CheckCircle } from "lucide-react"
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
import { Switch } from "@/components/ui/switch"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { mockPricebookItems, mockServicePackages } from "@/data/mock-pricebook"
import { PricebookItem, ServicePackage } from "@/types/pricebook"
import { format } from "date-fns"

export default function PricebookPage() {
  const [pricebookItems, setPricebookItems] = useState(mockPricebookItems)
  const [servicePackages, setServicePackages] = useState(mockServicePackages)
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState<string>("all")
  const [activeTab, setActiveTab] = useState("items")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [selectedItem, setSelectedItem] = useState<PricebookItem | null>(null)
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false)
  const [isCreatePackageOpen, setIsCreatePackageOpen] = useState(false)
  const [isEditPackageOpen, setIsEditPackageOpen] = useState(false)
  const [isViewPackageOpen, setIsViewPackageOpen] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<ServicePackage | null>(null)
  const [isEditItemOpen, setIsEditItemOpen] = useState(false)
  const [editItemData, setEditItemData] = useState<PricebookItem | null>(null)

  // Form state for adding new items
  const [newItem, setNewItem] = useState({
    sku: "",
    name: "",
    description: "",
    category: "",
    unitType: "",
    price: "",
    cost: "",
    inventoryCount: "",
    minInventoryLevel: "",
    reorderPoint: "",
    taxable: true,
    isActive: true
  })

  // Form state for creating packages
  const [newPackage, setNewPackage] = useState({
    name: "",
    description: "",
    items: [] as string[],
    packagePrice: "",
    savings: "",
    validityPeriod: "",
    isActive: true
  })

  // Auto-save functionality
  useEffect(() => {
    const saveData = () => {
      localStorage.setItem('pricebookItems', JSON.stringify(pricebookItems))
      localStorage.setItem('servicePackages', JSON.stringify(servicePackages))
    }

    const timeoutId = setTimeout(saveData, 1000) // Auto-save after 1 second of inactivity
    return () => clearTimeout(timeoutId)
  }, [pricebookItems, servicePackages])

  // Load saved data on mount
  useEffect(() => {
    const savedItems = localStorage.getItem('pricebookItems')
    const savedPackages = localStorage.getItem('servicePackages')

    if (savedItems) {
      try {
        setPricebookItems(JSON.parse(savedItems))
      } catch (e) {
        console.error('Error loading saved pricebook items:', e)
      }
    }

    if (savedPackages) {
      try {
        setServicePackages(JSON.parse(savedPackages))
      } catch (e) {
        console.error('Error loading saved service packages:', e)
      }
    }
  }, [])

  const filteredItems = pricebookItems.filter(item => {
    const matchesSearch = 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = categoryFilter === "all" || item.category === categoryFilter
    
    return matchesSearch && matchesCategory
  })

  const stats = {
    totalItems: pricebookItems.length,
    activeItems: pricebookItems.filter(i => i.isActive).length,
    totalRevenue: pricebookItems.reduce((sum, i) => sum + i.totalRevenue, 0),
    avgMargin: Math.round(
      pricebookItems
        .filter(i => i.cost !== undefined)
        .reduce((sum, i) => sum + ((i.price - (i.cost || 0)) / i.price * 100), 0) /
      pricebookItems.filter(i => i.cost !== undefined).length
    ),
    // Inventory stats
    inventoryItems: pricebookItems.filter(i => i.inventoryCount !== undefined).length,
    lowStockItems: pricebookItems.filter(i => {
      if (!i.inventoryCount || !i.reorderPoint) return false
      return i.inventoryCount <= i.reorderPoint
    }).length,
    totalInventoryValue: pricebookItems
      .filter(i => i.inventoryCount !== undefined && i.cost !== undefined)
      .reduce((sum, i) => sum + (i.inventoryCount! * (i.cost || 0)), 0)
  }

  const getCategoryBadgeColor = (category: string) => {
    switch (category) {
      case "Labor": return "default"
      case "Parts": return "secondary"
      case "Equipment": return "outline"
      case "Service Plans": return "default"
      case "Diagnostic": return "secondary"
      case "Emergency": return "destructive"
      default: return "outline"
    }
  }

  const calculateMargin = (price: number, cost?: number) => {
    if (!cost) return null
    return Math.round(((price - cost) / price) * 100)
  }

  const handleViewItem = (item: PricebookItem) => {
    setSelectedItem(item)
    setIsViewDialogOpen(true)
  }

  const handleViewPackage = (pkg: ServicePackage) => {
    setSelectedPackage(pkg)
    setIsViewPackageOpen(true)
  }

  const handleEditPackage = (pkg: ServicePackage) => {
    setSelectedPackage(pkg)
    setIsEditPackageOpen(true)
  }

  const handleEditItem = (item: PricebookItem) => {
    setEditItemData(item)
    setIsEditItemOpen(true)
  }

  const handleSaveEditedItem = (updatedData: any) => {
    if (!editItemData) return

    const updatedItem = {
      ...editItemData,
      ...updatedData,
      lastUpdated: new Date().toISOString().split('T')[0]
    }

    setPricebookItems(prev =>
      prev.map(item => item.id === editItemData.id ? updatedItem : item)
    )
    setIsEditItemOpen(false)
    setEditItemData(null)
  }

  const handleToggleItemStatus = (itemId: string) => {
    setPricebookItems(prev =>
      prev.map(item =>
        item.id === itemId
          ? { ...item, isActive: !item.isActive, lastUpdated: new Date().toISOString().split('T')[0] }
          : item
      )
    )
  }

  const handleDeleteItem = (itemId: string) => {
    if (confirm('Are you sure you want to delete this item? This action cannot be undone.')) {
      setPricebookItems(prev => prev.filter(item => item.id !== itemId))
    }
  }

  const handleExportData = () => {
    try {
      const exportData = {
        pricebookItems: pricebookItems,
        servicePackages: servicePackages,
        exportDate: new Date().toISOString(),
        totalItems: pricebookItems.length,
        activeItems: pricebookItems.filter(i => i.isActive).length
      }

      const dataStr = JSON.stringify(exportData, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(dataBlob)
      link.download = `pricebook-export-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(link.href)

      alert('Pricebook data exported successfully!')
    } catch (error) {
      console.error('Error exporting data:', error)
      alert('Error exporting data. Please try again.')
    }
  }

  const handleCreatePackage = () => {
    if (!newPackage.name || !newPackage.packagePrice) {
      return // Basic validation
    }

    const pkg: ServicePackage = {
      id: `PKG${String(servicePackages.length + 1).padStart(3, '0')}`,
      name: newPackage.name,
      description: newPackage.description,
      items: newPackage.items,
      packagePrice: parseFloat(newPackage.packagePrice),
      savings: newPackage.savings ? parseFloat(newPackage.savings) : 0,
      validityPeriod: newPackage.validityPeriod || undefined,
      isActive: newPackage.isActive,
      createdDate: new Date().toISOString().split('T')[0],
      lastUpdated: new Date().toISOString().split('T')[0]
    }

    setServicePackages(prev => [...prev, pkg])
    setIsCreatePackageOpen(false)

    // Reset form
    setNewPackage({
      name: "",
      description: "",
      items: [],
      packagePrice: "",
      savings: "",
      validityPeriod: "",
      isActive: true
    })
  }

  const handleAddItem = () => {
    if (!newItem.sku || !newItem.name || !newItem.category || !newItem.unitType || !newItem.price) {
      return // Basic validation
    }

    const item: PricebookItem = {
      id: `PB${String(pricebookItems.length + 1).padStart(3, '0')}`,
      sku: newItem.sku,
      name: newItem.name,
      description: newItem.description,
      category: newItem.category as any,
      unitType: newItem.unitType as any,
      price: parseFloat(newItem.price),
      cost: newItem.cost ? parseFloat(newItem.cost) : undefined,
      taxable: newItem.taxable,
      isActive: newItem.isActive,
      lastUpdated: new Date().toISOString().split('T')[0],
      usageCount: 0,
      totalRevenue: 0,
      // Add inventory fields if applicable (Parts/Equipment)
      ...(["Parts", "Equipment"].includes(newItem.category) && {
        inventoryCount: newItem.inventoryCount ? parseInt(newItem.inventoryCount) : 0,
        minInventoryLevel: newItem.minInventoryLevel ? parseInt(newItem.minInventoryLevel) : undefined,
        reorderPoint: newItem.reorderPoint ? parseInt(newItem.reorderPoint) : undefined,
        lastRestocked: new Date().toISOString().split('T')[0]
      })
    }

    setPricebookItems(prev => [...prev, item])
    setIsAddDialogOpen(false)
    
    // Reset form
    setNewItem({
      sku: "",
      name: "",
      description: "",
      category: "",
      unitType: "",
      price: "",
      cost: "",
      inventoryCount: "",
      minInventoryLevel: "",
      reorderPoint: "",
      taxable: true,
      isActive: true
    })
  }

  const getInventoryStatus = (item: PricebookItem) => {
    if (!item.inventoryCount || item.inventoryCount === undefined) return null
    
    if (item.reorderPoint && item.inventoryCount <= item.reorderPoint) {
      return { status: 'reorder', color: 'destructive', icon: AlertTriangle }
    } else if (item.minInventoryLevel && item.inventoryCount <= item.minInventoryLevel) {
      return { status: 'low', color: 'secondary', icon: AlertTriangle }
    }
    return { status: 'good', color: 'default', icon: CheckCircle }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Pricebook</h1>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Item
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Add Pricebook Item</DialogTitle>
              <DialogDescription>
                Create a new service or product in your pricebook.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="sku">SKU</Label>
                  <Input 
                    id="sku" 
                    placeholder="LAB-STD-002" 
                    value={newItem.sku}
                    onChange={(e) => setNewItem(prev => ({ ...prev, sku: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select value={newItem.category} onValueChange={(value) => setNewItem(prev => ({ ...prev, category: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Labor">Labor</SelectItem>
                      <SelectItem value="Parts">Parts</SelectItem>
                      <SelectItem value="Equipment">Equipment</SelectItem>
                      <SelectItem value="Service Plans">Service Plans</SelectItem>
                      <SelectItem value="Diagnostic">Diagnostic</SelectItem>
                      <SelectItem value="Emergency">Emergency</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="name">Item Name</Label>
                <Input 
                  id="name" 
                  placeholder="Standard Service Call" 
                  value={newItem.name}
                  onChange={(e) => setNewItem(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea 
                  id="description" 
                  placeholder="Detailed description of the service or product..." 
                  value={newItem.description}
                  onChange={(e) => setNewItem(prev => ({ ...prev, description: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="unit-type">Unit Type</Label>
                  <Select value={newItem.unitType} onValueChange={(value) => setNewItem(prev => ({ ...prev, unitType: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select unit" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Hour">Hour</SelectItem>
                      <SelectItem value="Each">Each</SelectItem>
                      <SelectItem value="Flat Rate">Flat Rate</SelectItem>
                      <SelectItem value="Per Unit">Per Unit</SelectItem>
                      <SelectItem value="Per Visit">Per Visit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="price">Price</Label>
                  <Input 
                    id="price" 
                    type="number" 
                    placeholder="89.00" 
                    value={newItem.price}
                    onChange={(e) => setNewItem(prev => ({ ...prev, price: e.target.value }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cost">Cost (Optional)</Label>
                  <Input 
                    id="cost" 
                    type="number" 
                    placeholder="35.00" 
                    value={newItem.cost}
                    onChange={(e) => setNewItem(prev => ({ ...prev, cost: e.target.value }))}
                  />
                </div>
              </div>
              
              {/* Inventory fields for Parts and Equipment */}
              {(newItem.category === "Parts" || newItem.category === "Equipment") && (
                <div className="space-y-4 border-t pt-4">
                  <h4 className="text-sm font-medium">Inventory Tracking</h4>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="inventory-count">Current Stock</Label>
                      <Input 
                        id="inventory-count" 
                        type="number" 
                        placeholder="0" 
                        value={newItem.inventoryCount}
                        onChange={(e) => setNewItem(prev => ({ ...prev, inventoryCount: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="min-level">Min Level</Label>
                      <Input 
                        id="min-level" 
                        type="number" 
                        placeholder="5" 
                        value={newItem.minInventoryLevel}
                        onChange={(e) => setNewItem(prev => ({ ...prev, minInventoryLevel: e.target.value }))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="reorder-point">Reorder Point</Label>
                      <Input 
                        id="reorder-point" 
                        type="number" 
                        placeholder="10" 
                        value={newItem.reorderPoint}
                        onChange={(e) => setNewItem(prev => ({ ...prev, reorderPoint: e.target.value }))}
                      />
                    </div>
                  </div>
                </div>
              )}
              
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="taxable">Taxable</Label>
                  <Switch 
                    id="taxable" 
                    checked={newItem.taxable}
                    onCheckedChange={(checked) => setNewItem(prev => ({ ...prev, taxable: checked }))}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="active">Active</Label>
                  <Switch 
                    id="active" 
                    checked={newItem.isActive}
                    onCheckedChange={(checked) => setNewItem(prev => ({ ...prev, isActive: checked }))}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddItem}>
                Create Item
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {stats.lowStockItems > 0 && (
        <Card className="border-destructive bg-destructive/5">
          <div className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <h3 className="font-semibold text-destructive">Low Stock Alert</h3>
            </div>
            <p className="text-sm text-muted-foreground mb-3">
              {stats.lowStockItems} items are below reorder point and need immediate attention.
            </p>
            <div className="flex flex-wrap gap-2">
              {pricebookItems
                .filter(item => {
                  if (!item.inventoryCount || !item.reorderPoint) return false
                  return item.inventoryCount <= item.reorderPoint
                })
                .slice(0, 5)
                .map(item => (
                  <Badge key={item.id} variant="destructive" className="text-xs">
                    {item.name} ({item.inventoryCount} left)
                  </Badge>
                ))}
              {stats.lowStockItems > 5 && (
                <Badge variant="outline" className="text-xs">
                  +{stats.lowStockItems - 5} more
                </Badge>
              )}
            </div>
          </div>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-4">
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Total Items</p>
            <Tag className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.totalItems}</p>
          <p className="text-xs text-muted-foreground mt-1">{stats.activeItems} active</p>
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
            <p className="text-sm font-medium text-muted-foreground">Avg Margin</p>
            <Percent className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.avgMargin}%</p>
        </Card>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-muted-foreground">Inventory Items</p>
            <Package className="h-4 w-4 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold mt-2">{stats.inventoryItems}</p>
          <p className="text-xs text-muted-foreground mt-1">
            {stats.lowStockItems > 0 && (
              <span className="text-red-600 flex items-center gap-1">
                <AlertTriangle className="h-3 w-3" />
                {stats.lowStockItems} low stock
              </span>
            )}
            {stats.lowStockItems === 0 && "All stock levels OK"}
          </p>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="items">Items</TabsTrigger>
          <TabsTrigger value="packages">Service Packages</TabsTrigger>
        </TabsList>

        <TabsContent value="items" className="space-y-4">
          <Card>
            <div className="p-6 border-b">
              <div className="flex gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search items..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                  />
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All categories</SelectItem>
                    <SelectItem value="Labor">Labor</SelectItem>
                    <SelectItem value="Parts">Parts</SelectItem>
                    <SelectItem value="Equipment">Equipment</SelectItem>
                    <SelectItem value="Service Plans">Service Plans</SelectItem>
                    <SelectItem value="Diagnostic">Diagnostic</SelectItem>
                    <SelectItem value="Emergency">Emergency</SelectItem>
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={handleExportData}>
                  <FileText className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Name/Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Margin</TableHead>
                  <TableHead>Inventory</TableHead>
                  <TableHead>Usage</TableHead>
                  <TableHead>Revenue</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredItems.map((item) => {
                  const margin = calculateMargin(item.price, item.cost)
                  const inventoryStatus = getInventoryStatus(item)
                  return (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{item.name}</div>
                          <div className="text-sm text-muted-foreground line-clamp-1">
                            {item.description}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getCategoryBadgeColor(item.category)}>
                          {item.category}
                        </Badge>
                      </TableCell>
                      <TableCell>{item.unitType}</TableCell>
                      <TableCell className="font-medium">${item.price}</TableCell>
                      <TableCell>
                        {margin !== null ? (
                          <Badge variant={margin > 50 ? "default" : margin > 30 ? "secondary" : "outline"}>
                            {margin}%
                          </Badge>
                        ) : "-"}
                      </TableCell>
                      <TableCell>
                        {item.inventoryCount !== undefined ? (
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{item.inventoryCount}</span>
                            {inventoryStatus && (
                              <Badge variant={inventoryStatus.color as any} className="flex items-center gap-1">
                                <inventoryStatus.icon className="h-3 w-3" />
                                {inventoryStatus.status === 'reorder' ? 'Reorder' : 
                                 inventoryStatus.status === 'low' ? 'Low' : 'OK'}
                              </Badge>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <TrendingUp className="h-3 w-3 text-muted-foreground" />
                          {item.usageCount}
                        </div>
                      </TableCell>
                      <TableCell>${(item.totalRevenue / 1000).toFixed(1)}K</TableCell>
                      <TableCell>
                        <Badge variant={item.isActive ? "default" : "outline"}>
                          {item.isActive ? "Active" : "Inactive"}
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
                            <DropdownMenuItem onClick={() => handleViewItem(item)}>
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleEditItem(item)}>Edit Item</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => alert(`Usage History for ${item.name}:\n\nTotal Uses: ${item.usageCount}\nTotal Revenue: $${item.totalRevenue.toLocaleString()}\nLast Updated: ${item.lastUpdated}\n\nDetailed usage history would be available in a full implementation.`)}>View Usage History</DropdownMenuItem>
                            {item.inventoryCount !== undefined && (
                              <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => {
                                  const newStock = prompt(`Update stock for ${item.name}.\nCurrent stock: ${item.inventoryCount}\n\nEnter new stock level:`, item.inventoryCount.toString())
                                  if (newStock !== null && !isNaN(parseInt(newStock))) {
                                    setPricebookItems(prev =>
                                      prev.map(i =>
                                        i.id === item.id
                                          ? { ...i, inventoryCount: parseInt(newStock), lastRestocked: new Date().toISOString().split('T')[0] }
                                          : i
                                      )
                                    )
                                  }
                                }}>Update Stock</DropdownMenuItem>
                              </>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => handleToggleItemStatus(item.id)}>
                              {item.isActive ? "Deactivate" : "Activate"}
                            </DropdownMenuItem>
                            <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteItem(item.id)}>
                              Delete Item
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="packages" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {servicePackages.map((pkg) => (
              <Card key={pkg.id} className="p-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="font-semibold text-lg">{pkg.name}</h3>
                    <p className="text-sm text-muted-foreground mt-1">{pkg.description}</p>
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-2xl font-bold">${pkg.packagePrice}</span>
                      <Badge variant="default">Save ${pkg.savings}</Badge>
                    </div>
                    {pkg.validityPeriod && (
                      <p className="text-sm text-muted-foreground">Valid: {pkg.validityPeriod}</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium">Includes:</p>
                    <ul className="text-sm text-muted-foreground space-y-1">
                      {pkg.items.map((itemId, idx) => {
                        const item = pricebookItems.find(i => i.id === itemId)
                        return item ? <li key={idx}>• {item.name}</li> : null
                      })}
                    </ul>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleEditPackage(pkg)}
                    >
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1"
                      onClick={() => handleViewPackage(pkg)}
                    >
                      View Details
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
            <Card className="p-6 border-dashed">
              <div className="flex flex-col items-center justify-center h-full space-y-2 text-muted-foreground">
                <Package className="h-8 w-8" />
                <p className="font-medium">Create Package</p>
                <p className="text-sm text-center">Bundle services for customer savings</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="mt-4"
                  onClick={() => setIsCreatePackageOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Package
                </Button>
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-2xl">
          {selectedItem && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedItem.name}</DialogTitle>
                <DialogDescription>
                  SKU: {selectedItem.sku}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Category</Label>
                    <div className="mt-1">
                      <Badge variant={getCategoryBadgeColor(selectedItem.category)}>
                        {selectedItem.category}
                      </Badge>
                      {selectedItem.subcategory && (
                        <span className="ml-2 text-sm text-muted-foreground">
                          / {selectedItem.subcategory}
                        </span>
                      )}
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Status</Label>
                    <div className="mt-1">
                      <Badge variant={selectedItem.isActive ? "default" : "outline"}>
                        {selectedItem.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Description</Label>
                  <p className="mt-1">{selectedItem.description}</p>
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Unit Type</Label>
                    <p className="mt-1">{selectedItem.unitType}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Price</Label>
                    <p className="mt-1 text-lg font-semibold">${selectedItem.price}</p>
                  </div>
                  {selectedItem.cost !== undefined && (
                    <div>
                      <Label className="text-muted-foreground">Cost</Label>
                      <p className="mt-1">${selectedItem.cost}</p>
                    </div>
                  )}
                </div>
                {(selectedItem.minimumCharge || selectedItem.maximumCharge) && (
                  <div className="grid grid-cols-2 gap-4">
                    {selectedItem.minimumCharge && (
                      <div>
                        <Label className="text-muted-foreground">Minimum Charge</Label>
                        <p className="mt-1">${selectedItem.minimumCharge}</p>
                      </div>
                    )}
                    {selectedItem.maximumCharge && (
                      <div>
                        <Label className="text-muted-foreground">Maximum Charge</Label>
                        <p className="mt-1">${selectedItem.maximumCharge}</p>
                      </div>
                    )}
                  </div>
                )}
                {selectedItem.modifiers && selectedItem.modifiers.length > 0 && (
                  <div>
                    <Label className="text-muted-foreground">Price Modifiers</Label>
                    <div className="mt-2 space-y-2">
                      {selectedItem.modifiers.map((mod) => (
                        <div key={mod.id} className="flex items-center justify-between p-2 border rounded">
                          <span className="text-sm">{mod.name}</span>
                          <Badge variant="outline">
                            {mod.type === "Percentage" ? `${mod.value}%` : `$${mod.value}`}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {/* Inventory Information */}
                {selectedItem.inventoryCount !== undefined && (
                  <div className="space-y-4 pt-4 border-t">
                    <h4 className="text-sm font-medium">Inventory Status</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <Card className="p-4">
                        <p className="text-sm text-muted-foreground">Current Stock</p>
                        <div className="flex items-center gap-2 mt-1">
                          <p className="text-2xl font-bold">{selectedItem.inventoryCount}</p>
                          {(() => {
                            const status = getInventoryStatus(selectedItem)
                            return status && (
                              <Badge variant={status.color as any} className="flex items-center gap-1">
                                <status.icon className="h-3 w-3" />
                                {status.status === 'reorder' ? 'Reorder' : 
                                 status.status === 'low' ? 'Low' : 'OK'}
                              </Badge>
                            )
                          })()}
                        </div>
                      </Card>
                      {selectedItem.reorderPoint && (
                        <Card className="p-4">
                          <p className="text-sm text-muted-foreground">Reorder Point</p>
                          <p className="text-2xl font-bold">{selectedItem.reorderPoint}</p>
                        </Card>
                      )}
                      {selectedItem.lastRestocked && (
                        <Card className="p-4">
                          <p className="text-sm text-muted-foreground">Last Restocked</p>
                          <p className="text-lg font-semibold">{format(new Date(selectedItem.lastRestocked), "MMM d, yyyy")}</p>
                        </Card>
                      )}
                    </div>
                  </div>
                )}
                
                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                  <Card className="p-4">
                    <p className="text-sm text-muted-foreground">Times Used</p>
                    <p className="text-2xl font-bold">{selectedItem.usageCount}</p>
                  </Card>
                  <Card className="p-4">
                    <p className="text-sm text-muted-foreground">Total Revenue</p>
                    <p className="text-2xl font-bold">${selectedItem.totalRevenue.toLocaleString()}</p>
                  </Card>
                </div>
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                  <span>Last updated: {format(new Date(selectedItem.lastUpdated), "MMM d, yyyy")}</span>
                  <span>
                    {selectedItem.laborHours && `Labor hours: ${selectedItem.laborHours}`}
                  </span>
                </div>
                {selectedItem.notes && (
                  <div>
                    <Label className="text-muted-foreground">Notes</Label>
                    <p className="mt-1 text-sm">{selectedItem.notes}</p>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Package Dialog */}
      <Dialog open={isCreatePackageOpen} onOpenChange={setIsCreatePackageOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Service Package</DialogTitle>
            <DialogDescription>
              Bundle multiple services together for customer savings.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="package-name">Package Name</Label>
                <Input
                  id="package-name"
                  placeholder="Annual Maintenance Plan"
                  value={newPackage.name}
                  onChange={(e) => setNewPackage(prev => ({ ...prev, name: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="package-price">Package Price</Label>
                <Input
                  id="package-price"
                  type="number"
                  placeholder="450.00"
                  value={newPackage.packagePrice}
                  onChange={(e) => setNewPackage(prev => ({ ...prev, packagePrice: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="package-description">Description</Label>
              <Textarea
                id="package-description"
                placeholder="Comprehensive annual maintenance package..."
                value={newPackage.description}
                onChange={(e) => setNewPackage(prev => ({ ...prev, description: e.target.value }))}
                rows={3}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="savings">Savings Amount</Label>
                <Input
                  id="savings"
                  type="number"
                  placeholder="75.00"
                  value={newPackage.savings}
                  onChange={(e) => setNewPackage(prev => ({ ...prev, savings: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="validity-period">Validity Period (Optional)</Label>
                <Input
                  id="validity-period"
                  placeholder="1 year"
                  value={newPackage.validityPeriod}
                  onChange={(e) => setNewPackage(prev => ({ ...prev, validityPeriod: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="package-active">Active Package</Label>
              <Switch
                id="package-active"
                checked={newPackage.isActive}
                onCheckedChange={(checked) => setNewPackage(prev => ({ ...prev, isActive: checked }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreatePackageOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreatePackage}>
              Create Package
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Package Dialog */}
      <Dialog open={isViewPackageOpen} onOpenChange={setIsViewPackageOpen}>
        <DialogContent className="max-w-2xl">
          {selectedPackage && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedPackage.name}</DialogTitle>
                <DialogDescription>
                  Package ID: {selectedPackage.id}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label className="text-muted-foreground">Description</Label>
                  <p className="mt-1">{selectedPackage.description}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Package Price</Label>
                    <p className="mt-1 text-2xl font-bold">${selectedPackage.packagePrice}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Savings</Label>
                    <p className="mt-1 text-lg font-semibold text-green-600">${selectedPackage.savings}</p>
                  </div>
                </div>
                {selectedPackage.validityPeriod && (
                  <div>
                    <Label className="text-muted-foreground">Validity Period</Label>
                    <p className="mt-1">{selectedPackage.validityPeriod}</p>
                  </div>
                )}
                <div>
                  <Label className="text-muted-foreground">Status</Label>
                  <div className="mt-1">
                    <Badge variant={selectedPackage.isActive ? "default" : "outline"}>
                      {selectedPackage.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-muted-foreground">Included Items</Label>
                  <div className="mt-2 space-y-2">
                    {selectedPackage.items.map((itemId, idx) => {
                      const item = pricebookItems.find(i => i.id === itemId)
                      return item ? (
                        <div key={idx} className="flex items-center justify-between p-2 border rounded">
                          <span className="text-sm">{item.name}</span>
                          <span className="text-sm text-muted-foreground">${item.price}</span>
                        </div>
                      ) : null
                    })}
                  </div>
                </div>
                <div className="flex items-center justify-between text-sm text-muted-foreground pt-4 border-t">
                  <span>Created: {format(new Date(selectedPackage.createdDate || Date.now()), "MMM d, yyyy")}</span>
                  <span>Last updated: {format(new Date(selectedPackage.lastUpdated || Date.now()), "MMM d, yyyy")}</span>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Package Dialog */}
      <Dialog open={isEditPackageOpen} onOpenChange={setIsEditPackageOpen}>
        <DialogContent className="max-w-2xl">
          {selectedPackage && (
            <>
              <DialogHeader>
                <DialogTitle>Edit Service Package</DialogTitle>
                <DialogDescription>
                  Update package details and pricing.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-package-name">Package Name</Label>
                    <Input
                      id="edit-package-name"
                      defaultValue={selectedPackage.name}
                      placeholder="Annual Maintenance Plan"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-package-price">Package Price</Label>
                    <Input
                      id="edit-package-price"
                      type="number"
                      defaultValue={selectedPackage.packagePrice}
                      placeholder="450.00"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-package-description">Description</Label>
                  <Textarea
                    id="edit-package-description"
                    defaultValue={selectedPackage.description}
                    placeholder="Comprehensive annual maintenance package..."
                    rows={3}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-savings">Savings Amount</Label>
                    <Input
                      id="edit-savings"
                      type="number"
                      defaultValue={selectedPackage.savings}
                      placeholder="75.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-validity-period">Validity Period</Label>
                    <Input
                      id="edit-validity-period"
                      defaultValue={selectedPackage.validityPeriod || ""}
                      placeholder="1 year"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="edit-package-active">Active Package</Label>
                  <Switch
                    id="edit-package-active"
                    defaultChecked={selectedPackage.isActive}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsEditPackageOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => {
                  // Handle save logic here
                  setIsEditPackageOpen(false)
                  setSelectedPackage(null)
                }}>
                  Save Changes
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Item Dialog */}
      <Dialog open={isEditItemOpen} onOpenChange={setIsEditItemOpen}>
        <DialogContent className="max-w-2xl">
          {editItemData && (
            <>
              <DialogHeader>
                <DialogTitle>Edit Item: {editItemData.name}</DialogTitle>
                <DialogDescription>
                  Update item details and pricing.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-sku">SKU</Label>
                    <Input
                      id="edit-sku"
                      defaultValue={editItemData.sku}
                      placeholder="LAB-STD-002"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-category">Category</Label>
                    <Select defaultValue={editItemData.category}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Labor">Labor</SelectItem>
                        <SelectItem value="Parts">Parts</SelectItem>
                        <SelectItem value="Equipment">Equipment</SelectItem>
                        <SelectItem value="Service Plans">Service Plans</SelectItem>
                        <SelectItem value="Diagnostic">Diagnostic</SelectItem>
                        <SelectItem value="Emergency">Emergency</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-name">Item Name</Label>
                  <Input
                    id="edit-name"
                    defaultValue={editItemData.name}
                    placeholder="Standard Service Call"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-description">Description</Label>
                  <Textarea
                    id="edit-description"
                    defaultValue={editItemData.description}
                    placeholder="Detailed description of the service or product..."
                  />
                </div>
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-unit-type">Unit Type</Label>
                    <Select defaultValue={editItemData.unitType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select unit" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Hour">Hour</SelectItem>
                        <SelectItem value="Each">Each</SelectItem>
                        <SelectItem value="Flat Rate">Flat Rate</SelectItem>
                        <SelectItem value="Per Unit">Per Unit</SelectItem>
                        <SelectItem value="Per Visit">Per Visit</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-price">Price</Label>
                    <Input
                      id="edit-price"
                      type="number"
                      defaultValue={editItemData.price}
                      placeholder="89.00"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-cost">Cost (Optional)</Label>
                    <Input
                      id="edit-cost"
                      type="number"
                      defaultValue={editItemData.cost || ""}
                      placeholder="35.00"
                    />
                  </div>
                </div>

                {/* Inventory fields for Parts and Equipment */}
                {(editItemData.category === "Parts" || editItemData.category === "Equipment") && (
                  <div className="space-y-4 border-t pt-4">
                    <h4 className="text-sm font-medium">Inventory Tracking</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit-inventory-count">Current Stock</Label>
                        <Input
                          id="edit-inventory-count"
                          type="number"
                          defaultValue={editItemData.inventoryCount || 0}
                          placeholder="0"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit-min-level">Min Level</Label>
                        <Input
                          id="edit-min-level"
                          type="number"
                          defaultValue={editItemData.minInventoryLevel || ""}
                          placeholder="5"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit-reorder-point">Reorder Point</Label>
                        <Input
                          id="edit-reorder-point"
                          type="number"
                          defaultValue={editItemData.reorderPoint || ""}
                          placeholder="10"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="edit-taxable">Taxable</Label>
                    <Switch
                      id="edit-taxable"
                      defaultChecked={editItemData.taxable}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="edit-active">Active</Label>
                    <Switch
                      id="edit-active"
                      defaultChecked={editItemData.isActive}
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsEditItemOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={() => {
                  // Get form values and save
                  const form = document.querySelector('#edit-sku')?.closest('div')?.closest('div') as HTMLElement
                  if (!form) return

                  const formData = {
                    sku: (form.querySelector('#edit-sku') as HTMLInputElement)?.value,
                    name: (form.querySelector('#edit-name') as HTMLInputElement)?.value,
                    description: (form.querySelector('#edit-description') as HTMLTextAreaElement)?.value,
                    price: parseFloat((form.querySelector('#edit-price') as HTMLInputElement)?.value || '0'),
                    cost: (form.querySelector('#edit-cost') as HTMLInputElement)?.value ? parseFloat((form.querySelector('#edit-cost') as HTMLInputElement).value) : undefined,
                    taxable: (form.querySelector('#edit-taxable') as HTMLInputElement)?.checked,
                    isActive: (form.querySelector('#edit-active') as HTMLInputElement)?.checked,
                    ...(editItemData?.inventoryCount !== undefined && {
                      inventoryCount: parseInt((form.querySelector('#edit-inventory-count') as HTMLInputElement)?.value || '0'),
                      minInventoryLevel: (form.querySelector('#edit-min-level') as HTMLInputElement)?.value ? parseInt((form.querySelector('#edit-min-level') as HTMLInputElement).value) : undefined,
                      reorderPoint: (form.querySelector('#edit-reorder-point') as HTMLInputElement)?.value ? parseInt((form.querySelector('#edit-reorder-point') as HTMLInputElement).value) : undefined,
                    })
                  }

                  handleSaveEditedItem(formData)
                }}>
                  Save Changes
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}