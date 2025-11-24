import { JobType, ServiceType, Team, Technician, Priority, GeneralSettings } from "@/types/settings"

export const mockJobTypes: JobType[] = [
  { id: "1", name: "Repair", description: "General repair work", color: "#8b5cf6", isActive: true },
  { id: "2", name: "Installation", description: "New equipment installation", color: "#3b82f6", isActive: true },
  { id: "3", name: "Maintenance", description: "Routine maintenance", color: "#10b981", isActive: true },
  { id: "4", name: "Quote", description: "Service quotes and estimates", color: "#f59e0b", isActive: true },
  { id: "5", name: "Emergency", description: "Emergency service calls", color: "#ef4444", isActive: true },
]

export const mockServiceTypes: ServiceType[] = [
  { id: "1", name: "Air Cooled", description: "Air cooled systems", isActive: true },
  { id: "2", name: "Liquid Cooled", description: "Liquid cooled systems", isActive: true },
  { id: "3", name: "Repair", description: "General repairs", isActive: true },
  { id: "4", name: "Install", description: "New installations", isActive: true },
  { id: "5", name: "Diagnostic", description: "System diagnostics", isActive: true },
]

export const mockTeams: Team[] = [
  { 
    id: "1", 
    name: "Team Alpha", 
    description: "North region specialists",
    members: ["mike-johnson", "sarah-williams"],
    isActive: true 
  },
  { 
    id: "2", 
    name: "Team Bravo", 
    description: "South region specialists",
    members: ["tom-wilson", "lisa-chen"],
    isActive: true 
  },
  { 
    id: "3", 
    name: "Team Charlie", 
    description: "Emergency response team",
    members: [],
    isActive: false 
  },
]

export const mockTechnicians: Technician[] = [
  {
    id: "mike-johnson",
    name: "Mike Johnson",
    email: "mike.johnson@company.com",
    phone: "(555) 123-4567",
    teamId: "1",
    skills: ["Air Cooled", "Repair", "Diagnostic"],
    color: "#8b5cf6", // Purple
    isActive: true
  },
  {
    id: "sarah-williams",
    name: "Sarah Williams",
    email: "sarah.williams@company.com",
    phone: "(555) 234-5678",
    teamId: "1",
    skills: ["Liquid Cooled", "Install", "Maintenance"],
    color: "#ec4899", // Pink
    isActive: true
  },
  {
    id: "tom-wilson",
    name: "Tom Wilson",
    email: "tom.wilson@company.com",
    phone: "(555) 345-6789",
    teamId: "2",
    skills: ["Air Cooled", "Liquid Cooled", "Emergency"],
    color: "#6366f1", // Indigo
    isActive: true
  },
  {
    id: "lisa-chen",
    name: "Lisa Chen",
    email: "lisa.chen@company.com",
    phone: "(555) 456-7890",
    teamId: "2",
    skills: ["Diagnostic", "Repair", "Quote"],
    color: "#14b8a6", // Teal
    isActive: true
  },
]

export const mockPriorities: Priority[] = [
  { id: "1", name: "Low", level: 1, color: "#10b981", description: "Non-urgent tasks" },
  { id: "2", name: "Normal", level: 2, color: "#3b82f6", description: "Standard priority" },
  { id: "3", name: "High", level: 3, color: "#f59e0b", description: "Important tasks" },
  { id: "4", name: "Urgent", level: 4, color: "#ef4444", description: "Requires immediate attention" },
]

export const mockGeneralSettings: GeneralSettings = {
  defaultJobDuration: 1, // 1 hour default
}