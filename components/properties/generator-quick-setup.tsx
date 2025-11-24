"use client"

import { useState } from "react"
import { Zap, MapPin, Phone, User, Check, ChevronsUpDown, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Property, EquipmentItem } from "@/types/property"
import { useApp } from "@/contexts/app-context"
import { cn } from "@/lib/utils"
import { AddCustomerDialog } from "@/components/customers/add-customer-dialog"
import { US_STATES } from "@/types/customer"

interface GeneratorQuickSetupProps {
  onCreateProperty: (property: Omit<Property, 'id'>) => void
  onCancel: () => void
}

const QUICK_GENERATOR_TEMPLATES = [
  {
    name: "Residential 22kW",
    size: "22kW",
    brand: "Generac",
    model: "Guardian 7043",
    fuelType: "Natural Gas" as const,
    propertyType: "Residential" as const
  },
  {
    name: "Commercial 60kW",
    size: "60kW", 
    brand: "Kohler",
    model: "60REOZJB",
    fuelType: "Natural Gas" as const,
    propertyType: "Commercial" as const
  },
  {
    name: "Industrial Diesel",
    size: "80kW",
    brand: "Cummins", 
    model: "C80 N6",
    fuelType: "Diesel" as const,
    propertyType: "Industrial" as const
  }
]

export function GeneratorQuickSetup({ onCreateProperty, onCancel }: GeneratorQuickSetupProps) {
  const { customers } = useApp()
  const [selectedTemplate, setSelectedTemplate] = useState("")
  const [customerId, setCustomerId] = useState("")
  const [customerSearchOpen, setCustomerSearchOpen] = useState(false)
  const [isAddCustomerOpen, setIsAddCustomerOpen] = useState(false)
  const [address, setAddress] = useState("")
  const [city, setCity] = useState("")
  const [state, setState] = useState("")
  const [zipCode, setZipCode] = useState("")

  const template = QUICK_GENERATOR_TEMPLATES.find(t => t.name === selectedTemplate)
  const selectedCustomer = customers.find(c => c.id === customerId)

  const handleCreate = () => {
    if (!template || !selectedCustomer || !address || !city || !zipCode) return

    const equipment: EquipmentItem = {
      id: `EQ${Date.now()}`,
      type: "Generator",
      brand: template.brand,
      model: template.model,
      size: template.size,
      fuelType: template.fuelType,
    }

    const property: Omit<Property, 'id'> = {
      name: `${selectedCustomer.name} - Generator Service`,
      address,
      city,
      state,
      zipCode,
      type: template.propertyType,
      size: template.propertyType === "Residential" ? 2500 : 10000,
      customerId: selectedCustomer.id,
      customerName: selectedCustomer.name,
      primaryContactName: selectedCustomer.name,
      primaryContactPhone: selectedCustomer.phone,
      equipment: [equipment],
      activeJobs: 0,
      completedJobs: 0,
      serviceHistory: 0,
      totalRevenue: 0,
      status: "Active",
      hasGenerator: true,
      primaryEquipmentType: "Generator",
      tags: ["Generator", template.propertyType, "Quick Setup"],
    }

    onCreateProperty(property)
  }

  const handleCreateCustomer = () => {
    setCustomerSearchOpen(false)
    setIsAddCustomerOpen(true)
  }

  const handleCustomerCreated = (newCustomerId: string) => {
    setCustomerId(newCustomerId)
  }

  const isValid = selectedTemplate && customerId && address && city && state && zipCode

  return (
    <div className="space-y-6 max-w-2xl">
      <div className="text-center space-y-2">
        <div className="flex items-center justify-center gap-2">
          <Zap className="h-6 w-6 text-amber-600" />
          <h2 className="text-xl font-semibold">Generator Quick Setup</h2>
        </div>
        <p className="text-muted-foreground">
          Choose a common generator configuration and add basic property details
        </p>
      </div>

      {/* Template Selection */}
      <Card className="p-4 space-y-4">
        <h3 className="font-medium">Choose Generator Type</h3>
        <div className="grid gap-3">
          {QUICK_GENERATOR_TEMPLATES.map((tmpl) => (
            <button
              key={tmpl.name}
              onClick={() => setSelectedTemplate(tmpl.name)}
              className={`p-4 text-left border rounded-lg transition-colors ${
                selectedTemplate === tmpl.name 
                  ? "border-amber-500 bg-amber-50" 
                  : "border-border hover:border-amber-300"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">{tmpl.name}</h4>
                  <p className="text-sm text-muted-foreground">
                    {tmpl.brand} {tmpl.model} - {tmpl.size}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline">{tmpl.fuelType}</Badge>
                  <Badge variant="secondary">{tmpl.propertyType}</Badge>
                </div>
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* Customer Selection */}
      <Card className="p-4 space-y-4">
        <h3 className="font-medium flex items-center gap-2">
          <User className="h-4 w-4" />
          Customer Information
        </h3>
        <div className="space-y-2">
          <Label>Select Customer *</Label>
          <Popover open={customerSearchOpen} onOpenChange={setCustomerSearchOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={customerSearchOpen}
                className="w-full justify-between"
              >
                {selectedCustomer ? (
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <span className="truncate">{selectedCustomer.name}</span>
                  </div>
                ) : (
                  "Search customers..."
                )}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[400px] p-0">
              <Command>
                <CommandInput placeholder="Search by name or email..." />
                <CommandEmpty>
                  <div className="p-4 text-center space-y-2">
                    <p className="text-sm text-muted-foreground">No customer found.</p>
                    <Button variant="outline" size="sm" onClick={handleCreateCustomer} className="w-full">
                      <Plus className="h-4 w-4 mr-2" />
                      Create New Customer
                    </Button>
                  </div>
                </CommandEmpty>
                <CommandGroup className="max-h-[300px] overflow-y-auto">
                  {customers.map((customer) => (
                    <CommandItem
                      key={customer.id}
                      value={`${customer.name} ${customer.email}`}
                      onSelect={() => {
                        setCustomerId(customer.id)
                        setCustomerSearchOpen(false)
                      }}
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          customerId === customer.id ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <div className="flex flex-col">
                        <span className="font-medium">{customer.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {customer.email} • {customer.phone}
                        </span>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              </Command>
            </PopoverContent>
          </Popover>
          {selectedCustomer && (
            <div className="text-sm text-muted-foreground flex items-center gap-4 mt-2 p-2 bg-muted rounded">
              <div className="flex items-center gap-1">
                <Phone className="h-3 w-3" />
                {selectedCustomer.phone}
              </div>
              <div className="flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                {selectedCustomer.city}, {selectedCustomer.state}
              </div>
            </div>
          )}
        </div>
      </Card>

      <Card className="p-4 space-y-4">
        <h3 className="font-medium flex items-center gap-2">
          <MapPin className="h-4 w-4" />
          Property Address
        </h3>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="address">Street Address *</Label>
            <Input 
              id="address"
              placeholder="123 Main Street"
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
              <Select value={state} onValueChange={setState}>
                <SelectTrigger>
                  <SelectValue placeholder="Select state" />
                </SelectTrigger>
                <SelectContent>
                  {US_STATES.map((stateOption) => (
                    <SelectItem key={stateOption.value} value={stateOption.value}>
                      {stateOption.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
        </div>
      </Card>

      {/* Preview */}
      {template && (
        <Card className="p-4 border-amber-200 bg-amber-50/50">
          <h3 className="font-medium mb-3 flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-600" />
            Generator Setup Preview
          </h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Generator:</span>
              <span>{template.brand} {template.model}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Size:</span>
              <span>{template.size}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Fuel Type:</span>
              <span>{template.fuelType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Property Type:</span>
              <span>{template.propertyType}</span>
            </div>
          </div>
        </Card>
      )}

      <div className="flex gap-3 pt-4">
        <Button variant="outline" onClick={onCancel} className="flex-1">
          Cancel
        </Button>
        <Button
          onClick={handleCreate}
          disabled={!isValid}
          className="flex-1"
        >
          Create Property & Generator
        </Button>
      </div>

      {/* Nested Customer Creation Dialog */}
      <AddCustomerDialog
        open={isAddCustomerOpen}
        onOpenChange={setIsAddCustomerOpen}
        onCustomerAdded={handleCustomerCreated}
        initialGeneratorData={template ? {
          size: template.size,
          brand: template.brand,
          model: template.model,
          fuelType: template.fuelType,
        } : undefined}
      />
    </div>
  )
}
