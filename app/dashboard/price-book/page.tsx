"use client"

import { useState } from "react"
import { Plus, DollarSign, Clock, Package, Pencil, Trash2, Search, MoreVertical, Copy, Eye, EyeOff, Download } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { useApp } from "@/contexts/app-context"
import { useAuth } from "@/contexts/auth-context"
import { ServicePackage, ServicePackageType, ServiceFrequency } from "@/types/service-package"
import { toast } from "sonner"

export default function PriceBookPage() {
  const { servicePackages, addServicePackage, updateServicePackage, deleteServicePackage } = useApp()
  const { currentOrganization } = useAuth()
  const [searchQuery, setSearchQuery] = useState("")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingPackage, setEditingPackage] = useState<ServicePackage | null>(null)

  // Form state
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    serviceType: "Maintenance" as ServicePackageType,
    frequency: "Monthly" as ServiceFrequency,
    price: "",
    duration: "",
    isActive: true,
  })

  const filteredPackages = servicePackages.filter(pkg =>
    pkg.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pkg.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    pkg.serviceType.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const handleSubmit = async () => {
    if (!formData.name || !formData.price || !formData.duration) {
      toast.error("Please fill in all required fields")
      return
    }

    if (!currentOrganization) {
      toast.error("No organization context found")
      return
    }

    const packageData = {
      organizationId: currentOrganization.id,
      name: formData.name,
      description: formData.description,
      serviceType: formData.serviceType,
      frequency: formData.frequency,
      price: parseFloat(formData.price),
      duration: parseFloat(formData.duration),
      isActive: formData.isActive,
      settings: {},
      sortOrder: servicePackages.length,
    }

    try {
      if (editingPackage) {
        await updateServicePackage(editingPackage.id, packageData)
        toast.success("Service package updated")
        setEditingPackage(null)
      } else {
        await addServicePackage(packageData)
        toast.success("Service package created")
      }

      resetForm()
      setIsAddDialogOpen(false)
    } catch (error) {
      console.error('Error saving package:', error)
      toast.error(error instanceof Error ? error.message : "Failed to save service package")
    }
  }

  const handleEdit = (pkg: ServicePackage) => {
    setFormData({
      name: pkg.name,
      description: pkg.description || "",
      serviceType: pkg.serviceType,
      frequency: pkg.frequency,
      price: pkg.price.toString(),
      duration: pkg.duration.toString(),
      isActive: pkg.isActive,
    })
    setEditingPackage(pkg)
    setIsAddDialogOpen(true)
  }

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this service package?")) {
      await deleteServicePackage(id)
      toast.success("Service package deleted")
    }
  }

  const handleDuplicate = async (pkg: ServicePackage) => {
    if (!currentOrganization) {
      toast.error("No organization context found")
      return
    }

    const duplicateData = {
      organizationId: currentOrganization.id,
      name: `${pkg.name} (Copy)`,
      description: pkg.description,
      serviceType: pkg.serviceType,
      frequency: pkg.frequency,
      price: pkg.price,
      duration: pkg.duration,
      isActive: pkg.isActive,
      settings: pkg.settings,
      sortOrder: servicePackages.length,
    }

    try {
      await addServicePackage(duplicateData)
      toast.success("Service package duplicated")
    } catch (error) {
      console.error('Error duplicating package:', error)
      toast.error("Failed to duplicate service package")
    }
  }

  const handleToggleActive = async (pkg: ServicePackage) => {
    try {
      await updateServicePackage(pkg.id, { isActive: !pkg.isActive })
      toast.success(pkg.isActive ? "Package deactivated" : "Package activated")
    } catch (error) {
      console.error('Error toggling package status:', error)
      toast.error("Failed to update package status")
    }
  }

  const handleExport = () => {
    if (servicePackages.length === 0) {
      toast.error("No service packages to export")
      return
    }

    // Create CSV content
    const headers = ["Name", "Service Type", "Frequency", "Price", "Duration (hrs)", "Status", "Description"]
    const csvRows = [
      headers.join(","),
      ...servicePackages.map(pkg => [
        `"${pkg.name}"`,
        `"${pkg.serviceType}"`,
        `"${pkg.frequency}"`,
        pkg.price.toFixed(2),
        pkg.duration,
        pkg.isActive ? "Active" : "Inactive",
        `"${(pkg.description || "").replace(/"/g, '""')}"`,
      ].join(","))
    ]

    const csvContent = csvRows.join("\n")
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)

    link.setAttribute("href", url)
    link.setAttribute("download", `service-packages-${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    toast.success("Service packages exported successfully")
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      serviceType: "Maintenance",
      frequency: "Monthly",
      price: "",
      duration: "",
      isActive: true,
    })
    setEditingPackage(null)
  }

  const getFrequencyColor = (frequency: string) => {
    switch (frequency) {
      case "Weekly": return "bg-purple-100 text-purple-800"
      case "Bi-Weekly": return "bg-blue-100 text-blue-800"
      case "Monthly": return "bg-green-100 text-green-800"
      case "Quarterly": return "bg-yellow-100 text-yellow-800"
      case "Semi-Annual": return "bg-orange-100 text-orange-800"
      case "Annual": return "bg-red-100 text-red-800"
      default: return "bg-gray-100 text-gray-800"
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold">Price Book</h1>
          <p className="text-muted-foreground mt-1">
            Manage service packages and pricing templates
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
            setIsAddDialogOpen(open)
            if (!open) resetForm()
          }}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Package
              </Button>
            </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>
                {editingPackage ? "Edit Service Package" : "Create Service Package"}
              </DialogTitle>
              <DialogDescription>
                Define a reusable service package template with pricing and frequency
              </DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Package Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Monthly Generator Maintenance"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="price">Price ($) *</Label>
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    placeholder="150.00"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  placeholder="Describe what's included in this package..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="serviceType">Service Type *</Label>
                  <Select
                    value={formData.serviceType}
                    onValueChange={(value) => setFormData({ ...formData, serviceType: value as ServicePackageType })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Maintenance">Maintenance</SelectItem>
                      <SelectItem value="Inspection">Inspection</SelectItem>
                      <SelectItem value="Filter Change">Filter Change</SelectItem>
                      <SelectItem value="System Check">System Check</SelectItem>
                      <SelectItem value="Repair">Repair</SelectItem>
                      <SelectItem value="Installation">Installation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="frequency">Frequency *</Label>
                  <Select
                    value={formData.frequency}
                    onValueChange={(value) => setFormData({ ...formData, frequency: value as ServiceFrequency })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Weekly">Weekly</SelectItem>
                      <SelectItem value="Bi-Weekly">Bi-Weekly</SelectItem>
                      <SelectItem value="Monthly">Monthly</SelectItem>
                      <SelectItem value="Quarterly">Quarterly</SelectItem>
                      <SelectItem value="Semi-Annual">Semi-Annual</SelectItem>
                      <SelectItem value="Annual">Annual</SelectItem>
                      <SelectItem value="One-Time">One-Time</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="duration">Duration (hours) *</Label>
                  <Input
                    id="duration"
                    type="number"
                    step="0.25"
                    placeholder="2.5"
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Switch
                  id="isActive"
                  checked={formData.isActive}
                  onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                />
                <Label htmlFor="isActive">Active (available for selection)</Label>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => {
                resetForm()
                setIsAddDialogOpen(false)
              }}>
                Cancel
              </Button>
              <Button onClick={handleSubmit}>
                {editingPackage ? "Update Package" : "Create Package"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search service packages..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {filteredPackages.map((pkg) => (
          <Card key={pkg.id} className="p-4 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">{pkg.name}</h3>
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Actions</DropdownMenuLabel>
                  <DropdownMenuItem onClick={() => handleEdit(pkg)}>
                    <Pencil className="h-4 w-4 mr-2" />
                    Edit Package
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleDuplicate(pkg)}>
                    <Copy className="h-4 w-4 mr-2" />
                    Duplicate
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => handleToggleActive(pkg)}>
                    {pkg.isActive ? (
                      <>
                        <EyeOff className="h-4 w-4 mr-2" />
                        Deactivate
                      </>
                    ) : (
                      <>
                        <Eye className="h-4 w-4 mr-2" />
                        Activate
                      </>
                    )}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => handleDelete(pkg.id)}
                    className="text-red-600 focus:text-red-600 focus:bg-red-50"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {pkg.description && (
              <p className="text-sm text-muted-foreground mb-3 line-clamp-2">
                {pkg.description}
              </p>
            )}

            <div className="space-y-2 mb-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Service Type:</span>
                <Badge variant="outline">{pkg.serviceType}</Badge>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Frequency:</span>
                <Badge className={getFrequencyColor(pkg.frequency)}>
                  {pkg.frequency}
                </Badge>
              </div>

              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-1 text-muted-foreground">
                  <DollarSign className="h-3 w-3" />
                  Price:
                </div>
                <span className="font-semibold text-lg">
                  ${pkg.price.toFixed(2)}
                </span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-1 text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  Duration:
                </div>
                <span>{pkg.duration} hrs</span>
              </div>
            </div>

            {!pkg.isActive && (
              <Badge variant="secondary" className="w-full justify-center">
                Inactive
              </Badge>
            )}
          </Card>
        ))}
      </div>

      {filteredPackages.length === 0 && (
        <div className="text-center py-12">
          <Package className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No service packages found</h3>
          <p className="text-muted-foreground mb-4">
            Create your first service package to get started
          </p>
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Package
          </Button>
        </div>
      )}
    </div>
  )
}
