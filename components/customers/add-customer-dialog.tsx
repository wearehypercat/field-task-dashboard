"use client"

import { useState, useEffect } from "react"
import { useApp } from "@/contexts/app-context"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { US_STATES } from "@/types/customer"

interface AddCustomerDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCustomerAdded?: (customerId: string) => void
  initialGeneratorData?: {
    size?: string
    brand?: string
    model?: string
    fuelType?: string
  }
}

export function AddCustomerDialog({ open, onOpenChange, onCustomerAdded, initialGeneratorData }: AddCustomerDialogProps) {
  const { addCustomer, users } = useApp()
  const [formData, setFormData] = useState({
    name: "",
    type: "Residential",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    notes: "",
    hasGenerator: !!initialGeneratorData,
    generatorSize: initialGeneratorData?.size || "",
    generatorSerial: "",
    generatorInstallDate: "",
    generatorBrand: initialGeneratorData?.brand || "",
    generatorModel: initialGeneratorData?.model || "",
    fuelType: initialGeneratorData?.fuelType || "",
  })

  // Update generator fields when initialGeneratorData changes and dialog opens
  useEffect(() => {
    if (open && initialGeneratorData) {
      setFormData(prev => ({
        ...prev,
        hasGenerator: true,
        generatorSize: initialGeneratorData.size || "",
        generatorBrand: initialGeneratorData.brand || "",
        generatorModel: initialGeneratorData.model || "",
        fuelType: initialGeneratorData.fuelType || "",
      }))
    }
  }, [open, initialGeneratorData])

  const handleSubmit = async () => {
    // Get organization ID from first user or use HighLevel location ID
    const organizationId = users.length > 0
      ? users[0].organizationId
      : (typeof window !== 'undefined' ? localStorage.getItem('hl_location_id') || 'default-org' : 'default-org')

    const created = await addCustomer({
      organizationId,
      name: formData.name,
      type: formData.type as "Residential" | "Commercial",
      email: formData.email,
      phone: formData.phone,
      address: formData.address,
      city: formData.city,
      state: formData.state,
      zipCode: formData.zipCode,
      status: "Active",
      createdAt: new Date().toISOString().slice(0, 10),
      totalJobs: 0,
      totalRevenue: 0,
      notes: formData.notes,
      generatorInfo: formData.hasGenerator ? {
        hasGenerator: true,
        generatorSize: formData.generatorSize,
        generatorSerial: formData.generatorSerial,
        generatorInstallDate: formData.generatorInstallDate,
        generatorBrand: formData.generatorBrand,
        generatorModel: formData.generatorModel,
        fuelType: formData.fuelType as "Natural Gas" | "Propane" | "Diesel" | "Gasoline" | undefined,
      } : { hasGenerator: false },
    })

    if (created && onCustomerAdded) {
      onCustomerAdded(created.id)
    }

    onOpenChange(false)
    resetForm()
  }

  const resetForm = () => {
    setFormData({
      name: "",
      type: "Residential",
      email: "",
      phone: "",
      address: "",
      city: "",
      state: "",
      zipCode: "",
      notes: "",
      hasGenerator: false,
      generatorSize: "",
      generatorSerial: "",
      generatorInstallDate: "",
      generatorBrand: "",
      generatorModel: "",
      fuelType: "",
    })
  }

  return (
    <Dialog open={open} onOpenChange={(open) => {
      if (!open) resetForm()
      onOpenChange(open)
    }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add Customer</DialogTitle>
          <DialogDescription>
            Create a new customer record with contact and generator information
          </DialogDescription>
        </DialogHeader>
        <Tabs defaultValue="basic" className="mt-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="address">Address</TabsTrigger>
            <TabsTrigger value="generator">Generator</TabsTrigger>
          </TabsList>
          <TabsContent value="basic" className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="type">Type</Label>
                <Select value={formData.type} onValueChange={(value) => setFormData({ ...formData, type: value })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Residential">Residential</SelectItem>
                    <SelectItem value="Commercial">Commercial</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email *</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="john@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone *</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="(555) 123-4567"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="notes">Notes</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Additional notes..."
                rows={3}
              />
            </div>
          </TabsContent>
          <TabsContent value="address" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="address">Street Address *</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="123 Main St"
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City *</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  placeholder="Houston"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State *</Label>
                <Select value={formData.state} onValueChange={(value) => setFormData({ ...formData, state: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select state" />
                  </SelectTrigger>
                  <SelectContent>
                    {US_STATES.map((state) => (
                      <SelectItem key={state.value} value={state.value}>
                        {state.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="zipCode">Zip Code *</Label>
                <Input
                  id="zipCode"
                  value={formData.zipCode}
                  onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                  placeholder="77001"
                />
              </div>
            </div>
          </TabsContent>
          <TabsContent value="generator" className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="hasGenerator"
                checked={formData.hasGenerator}
                onCheckedChange={(checked) => setFormData({ ...formData, hasGenerator: checked as boolean })}
              />
              <Label htmlFor="hasGenerator">Customer has a generator</Label>
            </div>
            {formData.hasGenerator && (
              <div className="space-y-4 pl-6 border-l-2 border-amber-200">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="generatorSize">Generator Size</Label>
                    <Input
                      id="generatorSize"
                      value={formData.generatorSize}
                      onChange={(e) => setFormData({ ...formData, generatorSize: e.target.value })}
                      placeholder="20kW"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="fuelType">Fuel Type</Label>
                    <Select value={formData.fuelType} onValueChange={(value) => setFormData({ ...formData, fuelType: value })}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select fuel type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Natural Gas">Natural Gas</SelectItem>
                        <SelectItem value="Propane">Propane</SelectItem>
                        <SelectItem value="Diesel">Diesel</SelectItem>
                        <SelectItem value="Gasoline">Gasoline</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="generatorBrand">Brand</Label>
                    <Input
                      id="generatorBrand"
                      value={formData.generatorBrand}
                      onChange={(e) => setFormData({ ...formData, generatorBrand: e.target.value })}
                      placeholder="Generac"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="generatorModel">Model</Label>
                    <Input
                      id="generatorModel"
                      value={formData.generatorModel}
                      onChange={(e) => setFormData({ ...formData, generatorModel: e.target.value })}
                      placeholder="Model Number"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="generatorSerial">Serial Number</Label>
                    <Input
                      id="generatorSerial"
                      value={formData.generatorSerial}
                      onChange={(e) => setFormData({ ...formData, generatorSerial: e.target.value })}
                      placeholder="Serial Number"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="generatorInstallDate">Install Date</Label>
                    <Input
                      id="generatorInstallDate"
                      type="date"
                      value={formData.generatorInstallDate}
                      onChange={(e) => setFormData({ ...formData, generatorInstallDate: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!formData.name || !formData.email || !formData.phone || !formData.address || !formData.city || !formData.state || !formData.zipCode}
          >
            Add Customer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}