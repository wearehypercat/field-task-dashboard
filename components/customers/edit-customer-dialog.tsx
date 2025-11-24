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

interface EditCustomerDialogProps {
  customer: any
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function EditCustomerDialog({ customer, open, onOpenChange }: EditCustomerDialogProps) {
  const { updateCustomer } = useApp()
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
    hasGenerator: false,
    generatorSize: "",
    generatorSerial: "",
    generatorInstallDate: "",
    generatorBrand: "",
    generatorModel: "",
    fuelType: "",
  })

  useEffect(() => {
    if (customer) {
      setFormData({
        name: customer.name || "",
        type: customer.type || "Residential",
        email: customer.email || "",
        phone: customer.phone || "",
        address: customer.address || "",
        city: customer.city || "",
        state: customer.state || "",
        zipCode: customer.zipCode || "",
        notes: customer.notes || "",
        hasGenerator: customer.generatorInfo?.hasGenerator || false,
        generatorSize: customer.generatorInfo?.generatorSize || "",
        generatorSerial: customer.generatorInfo?.generatorSerial || "",
        generatorInstallDate: customer.generatorInfo?.generatorInstallDate || "",
        generatorBrand: customer.generatorInfo?.generatorBrand || "",
        generatorModel: customer.generatorInfo?.generatorModel || "",
        fuelType: customer.generatorInfo?.fuelType || "",
      })
    }
  }, [customer])

  const handleSubmit = () => {
    updateCustomer(customer.id, {
      ...formData,
      type: formData.type as "Residential" | "Commercial",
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
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Customer</DialogTitle>
          <DialogDescription>
            Update customer information and generator details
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
                <Label htmlFor="edit-name">Name *</Label>
                <Input
                  id="edit-name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-type">Type</Label>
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
                <Label htmlFor="edit-email">Email *</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone *</Label>
                <Input
                  id="edit-phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-notes">Notes</Label>
              <Textarea
                id="edit-notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>
          </TabsContent>
          <TabsContent value="address" className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-address">Street Address *</Label>
              <Input
                id="edit-address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-city">City *</Label>
                <Input
                  id="edit-city"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-state">State *</Label>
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
                <Label htmlFor="edit-zipCode">Zip Code *</Label>
                <Input
                  id="edit-zipCode"
                  value={formData.zipCode}
                  onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                />
              </div>
            </div>
          </TabsContent>
          <TabsContent value="generator" className="space-y-4">
            <div className="flex items-center space-x-2">
              <Checkbox
                id="edit-hasGenerator"
                checked={formData.hasGenerator}
                onCheckedChange={(checked) => setFormData({ ...formData, hasGenerator: checked as boolean })}
              />
              <Label htmlFor="edit-hasGenerator">Customer has a generator</Label>
            </div>
            {formData.hasGenerator && (
              <div className="space-y-4 pl-6 border-l-2 border-amber-200">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-generatorSize">Generator Size</Label>
                    <Input
                      id="edit-generatorSize"
                      value={formData.generatorSize}
                      onChange={(e) => setFormData({ ...formData, generatorSize: e.target.value })}
                      placeholder="20kW"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-fuelType">Fuel Type</Label>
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
                    <Label htmlFor="edit-generatorBrand">Brand</Label>
                    <Input
                      id="edit-generatorBrand"
                      value={formData.generatorBrand}
                      onChange={(e) => setFormData({ ...formData, generatorBrand: e.target.value })}
                      placeholder="Generac"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-generatorModel">Model</Label>
                    <Input
                      id="edit-generatorModel"
                      value={formData.generatorModel}
                      onChange={(e) => setFormData({ ...formData, generatorModel: e.target.value })}
                      placeholder="Model Number"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-generatorSerial">Serial Number</Label>
                    <Input
                      id="edit-generatorSerial"
                      value={formData.generatorSerial}
                      onChange={(e) => setFormData({ ...formData, generatorSerial: e.target.value })}
                      placeholder="Serial Number"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-generatorInstallDate">Install Date</Label>
                    <Input
                      id="edit-generatorInstallDate"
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
            Save Changes
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}