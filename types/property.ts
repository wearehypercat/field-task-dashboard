export interface Property {
  id: string
  name: string
  address: string
  city: string
  state: string
  zipCode: string
  type: "Residential" | "Commercial" | "Industrial" | "Retail" | "Office"
  size: number // in square feet
  floors?: number
  units?: number // for multi-unit properties
  yearBuilt?: number
  customerId?: string
  customerName?: string
  organizationId?: string
  organizationName?: string
  primaryContactName?: string
  primaryContactPhone?: string
  siteContactName?: string
  siteContactPhone?: string
  accessInstructions?: string
  gateCode?: string
  parkingInstructions?: string
  equipment: EquipmentItem[]
  activeJobs: number
  completedJobs: number
  lastServiceDate?: string
  nextScheduledService?: string
  serviceHistory: number // total services performed
  totalRevenue: number
  notes?: string
  images?: string[]
  status: "Active" | "Inactive" | "Under Contract" | "Pending"
  tags?: string[]
  hasGenerator?: boolean // Quick indicator for generator presence
  primaryEquipmentType?: "Generator" | "HVAC" | "Mixed" // Primary service focus
}

export interface EquipmentItem {
  id: string
  type: "Generator" | "HVAC" | "RTU" | "Air Handler" | "Chiller" | "Boiler" | "Heat Pump" | "Other"
  brand: string
  model: string
  serialNumber?: string
  size?: string // KW for generators, BTU for HVAC, etc.
  fuelType?: "Natural Gas" | "Propane" | "Diesel" | "Gasoline" | "Solar" // For generators
  installDate?: string
  warrantyExpiration?: string
  lastServiceDate?: string
  notes?: string
}