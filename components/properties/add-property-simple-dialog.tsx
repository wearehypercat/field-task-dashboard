"use client"

import { useState } from "react"
import { Plus, Zap, Settings } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Card } from "@/components/ui/card"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { mockCustomers } from "@/data/mock-customers"
import { mockOrganizations } from "@/data/mock-organizations"
import { Property, EquipmentItem } from "@/types/property"

interface AddPropertySimpleDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onAddProperty: (property: Omit<Property, 'id'>) => void
}

const GENERATOR_BRANDS = [
  "Generac", "Kohler", "Cummins", "Caterpillar", "Briggs & Stratton", 
  "Westinghouse", "Champion", "Honda", "Yamaha", "Predator", "Other"
]

const GENERATOR_SIZES = [
  "7.5kW", "10kW", "12kW", "15kW", "20kW", "22kW", "24kW", "30kW", 
  "35kW", "40kW", "48kW", "60kW", "80kW", "100kW", "150kW", "200kW+", "Custom"
]

export function AddPropertySimpleDialog({ open, onOpenChange, onAddProperty }: AddPropertySimpleDialogProps) {
  const [quickSetup, setQuickSetup] = useState(true)
  const [customerType, setCustomerType] = useState<"individual" | "organization">("individual")
  const [addGenerator, setAddGenerator] = useState(true)
  
  // Property basic info
  const [propertyName, setPropertyName] = useState("")
  const [address, setAddress] = useState("")
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [zipCode, setZipCode] = useState("")
  const [propertyType, setPropertyType] = useState<Property['type']>("Residential")
  const [selectedCustomer, setSelectedCustomer] = useState("")
  
  // Generator info
  const [generatorBrand, setGeneratorBrand] = useState("")
  const [generatorModel, setGeneratorModel] = useState("")
  const [generatorSize, setGeneratorSize] = useState("")
  const [fuelType, setFuelType] = useState<EquipmentItem['fuelType']>("Natural Gas")
  const [serialNumber, setSerialNumber] = useState("")
  const [installDate, setInstallDate] = useState("")
  
  // Access info
  const [gateCode, setGateCode] = useState("")
  const [accessInstructions, setAccessInstructions] = useState("")
  const [notes, setNotes] = useState("")

  const handleSubmit = () => {
    const selectedCustomerData = customerType === "individual" 
      ? mockCustomers.find(c => c.id === selectedCustomer)
      : mockOrganizations.find(o => o.id === selectedCustomer)

    const equipment: EquipmentItem[] = addGenerator ? [{
      id: `EQ${Date.now()}`,
      type: "Generator" as const,
      brand: generatorBrand,
      model: generatorModel,
      size: generatorSize,
      fuelType,
      serialNumber: serialNumber || undefined,
      installDate: installDate || undefined,
    }] : []

    const property: Omit<Property, 'id'> = {
      name: propertyName || `${selectedCustomerData?.name} - ${address}`,
      address,
      city,
      state,
      zipCode,
      type: propertyType,
      size: 0, // Can be filled later if needed
      ...(customerType === "individual" ? {
        customerId: selectedCustomer,
        customerName: selectedCustomerData?.name,
      } : {
        organizationId: selectedCustomer,
        organizationName: selectedCustomerData?.name,
      }),
      primaryContactName: selectedCustomerData?.name,
      primaryContactPhone: selectedCustomerData?.phone,
      gateCode: gateCode || undefined,
      accessInstructions: accessInstructions || undefined,
      notes: notes || undefined,
      equipment,
      activeJobs: 0,
      completedJobs: 0,
      serviceHistory: 0,
      totalRevenue: 0,
      status: "Active",
      hasGenerator: addGenerator,
      primaryEquipmentType: addGenerator ? "Generator" : undefined,
      tags: addGenerator ? ["Generator"] : undefined,
    }

    onAddProperty(property)
    resetForm()
    onOpenChange(false)
  }

  const resetForm = () => {
    setQuickSetup(true)
    setCustomerType("individual")
    setAddGenerator(true)
    setPropertyName("")
    setAddress("")
    setCity("")
    setState("")
    setZipCode("")
    setPropertyType("Residential")
    setSelectedCustomer("")
    setGeneratorBrand("")
    setGeneratorModel("")
    setGeneratorSize("")
    setFuelType("Natural Gas")
    setSerialNumber("")
    setInstallDate("")
    setGateCode("")
    setAccessInstructions("")
    setNotes("")
  }

  const isValid = address && city && state && zipCode && selectedCustomer && 
    (!addGenerator || (generatorBrand && generatorModel))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-amber-600" />
            Add Property {quickSetup ? "(Quick Setup)" : "(Advanced)"}
          </DialogTitle>
          <DialogDescription>
            Simplified property setup for generator service customers
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Quick setup toggle */}
          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
            <div className="space-y-1">
              <p className="font-medium">Quick Generator Setup</p>
              <p className="text-sm text-muted-foreground">
                Streamlined setup for properties with one generator
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-muted-foreground" />
              <Switch 
                checked={quickSetup} 
                onCheckedChange={setQuickSetup}
              />
            </div>
          </div>

          {/* Customer Selection */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Customer Type</Label>
                <Select value={customerType} onValueChange={(value: "individual" | "organization") => setCustomerType(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="individual">Individual Customer</SelectItem>
                    <SelectItem value="organization">Organization</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Customer *</Label>
                <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select customer" />
                  </SelectTrigger>
                  <SelectContent>
                    {(customerType === "individual" ? mockCustomers : mockOrganizations).map(item => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Property Address */}
          <Card className="p-4 space-y-4">
            <h3 className="font-medium">Property Address</h3>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="address">Street Address *</Label>
                <Input 
                  id="address" 
                  placeholder="123 Main St" 
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City *</Label>
                  <Input 
                    id="city" 
                    placeholder="Dallas" 
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State *</Label>
                  <Input 
                    id="state" 
                    placeholder="TX" 
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zip">Zip Code *</Label>
                  <Input 
                    id="zip" 
                    placeholder="75201" 
                    value={zipCode}
                    onChange={(e) => setZipCode(e.target.value)}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Property Type</Label>
                  <Select value={propertyType} onValueChange={(value: Property['type']) => setPropertyType(value)}>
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
                <div className="space-y-2">
                  <Label htmlFor="property-name">Property Name (Optional)</Label>
                  <Input 
                    id="property-name" 
                    placeholder="Auto-generated from address"
                    value={propertyName}
                    onChange={(e) => setPropertyName(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Generator Setup */}
          <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-amber-600" />
                <h3 className="font-medium">Generator Setup</h3>
              </div>
              <Switch checked={addGenerator} onCheckedChange={setAddGenerator} />
            </div>
            
            {addGenerator && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Brand *</Label>
                    <Select value={generatorBrand} onValueChange={setGeneratorBrand}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select brand" />
                      </SelectTrigger>
                      <SelectContent>
                        {GENERATOR_BRANDS.map(brand => (
                          <SelectItem key={brand} value={brand}>{brand}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="generator-model">Model *</Label>
                    <Input 
                      id="generator-model" 
                      placeholder="Model number"
                      value={generatorModel}
                      onChange={(e) => setGeneratorModel(e.target.value)}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Size</Label>
                    <Select value={generatorSize} onValueChange={setGeneratorSize}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select size" />
                      </SelectTrigger>
                      <SelectContent>
                        {GENERATOR_SIZES.map(size => (
                          <SelectItem key={size} value={size}>{size}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Fuel Type</Label>
                    <Select value={fuelType} onValueChange={(value: EquipmentItem['fuelType']) => setFuelType(value)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Natural Gas">Natural Gas</SelectItem>
                        <SelectItem value="Propane">Propane</SelectItem>
                        <SelectItem value="Diesel">Diesel</SelectItem>
                        <SelectItem value="Gasoline">Gasoline</SelectItem>
                        <SelectItem value="Solar">Solar</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="serial">Serial Number</Label>
                    <Input 
                      id="serial" 
                      placeholder="Optional"
                      value={serialNumber}
                      onChange={(e) => setSerialNumber(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="install-date">Install Date</Label>
                    <Input 
                      id="install-date" 
                      type="date"
                      value={installDate}
                      onChange={(e) => setInstallDate(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}
          </Card>

          {/* Access Information */}
          {!quickSetup && (
            <Card className="p-4 space-y-4">
              <h3 className="font-medium">Access Information</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="gate-code">Gate/Door Code</Label>
                  <Input 
                    id="gate-code" 
                    placeholder="1234#"
                    value={gateCode}
                    onChange={(e) => setGateCode(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="access">Access Instructions</Label>
                  <Textarea 
                    id="access" 
                    placeholder="Special access requirements..."
                    rows={2}
                    value={accessInstructions}
                    onChange={(e) => setAccessInstructions(e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea 
                  id="notes" 
                  placeholder="Any other important information..."
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>
            </Card>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!isValid}>
            <Plus className="h-4 w-4 mr-2" />
            Create Property
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
