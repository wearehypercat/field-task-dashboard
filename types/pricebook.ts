export interface PricebookItem {
  id: string
  sku: string
  name: string
  description: string
  category: "Labor" | "Parts" | "Equipment" | "Service Plans" | "Diagnostic" | "Emergency"
  subcategory?: string
  unitType: "Hour" | "Each" | "Flat Rate" | "Per Unit" | "Per Visit"
  price: number
  cost?: number
  taxable: boolean
  laborHours?: number
  isActive: boolean
  minimumCharge?: number
  maximumCharge?: number
  modifiers?: PriceModifier[]
  notes?: string
  lastUpdated: string
  usageCount: number
  totalRevenue: number
  // Inventory tracking fields
  inventoryCount?: number
  minInventoryLevel?: number
  maxInventoryLevel?: number
  reorderPoint?: number
  lastRestocked?: string
}

export interface PriceModifier {
  id: string
  name: string
  type: "Percentage" | "Fixed"
  value: number
  conditions?: string
}

export interface ServicePackage {
  id: string
  name: string
  description: string
  items: string[] // PricebookItem IDs
  packagePrice: number
  savings: number
  validityPeriod?: string
  isActive: boolean
}