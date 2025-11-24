import type { Job } from "@/types/job"

export const mockJobs: Job[] = [
  {
    id: "JOB-8782",
    jobType: "Repair",
    status: "Completed",
    customerName: "Alice Johnson",
    address: "123 Maple St, Springfield",
    scheduledDate: "2025-06-10T09:00:00Z",
    assignedTeam: "Team Alpha",
    estimatedDuration: 1.5,
    coordinates: { lat: 39.7817, lng: -89.6501 }, // Springfield, IL
    serviceType: "repair",
  },
  {
    id: "JOB-7821",
    jobType: "Installation",
    status: "Scheduled",
    customerName: "Bob Williams",
    address: "456 Oak Ave, Metropolis",
    scheduledDate: "2025-06-14T11:00:00Z",
    assignedTeam: "Team Bravo",
    estimatedDuration: 3,
    coordinates: { lat: 40.7580, lng: -73.9855 }, // Metropolis (NYC area)
    serviceType: "install",
  },
  {
    id: "JOB-6543",
    jobType: "Maintenance",
    status: "In-Progress",
    customerName: "Charlie Brown",
    address: "789 Pine Ln, Gotham",
    scheduledDate: "2025-06-13T14:00:00Z",
    assignedTeam: "Team Alpha",
    estimatedDuration: 1,
    coordinates: { lat: 40.7282, lng: -74.0776 }, // Gotham (NYC area)
    serviceType: "air-cooled",
  },
  {
    id: "JOB-9876",
    jobType: "Quote",
    status: "Scheduled",
    customerName: "Diana Prince",
    address: "101 Amazon Cir, Themyscira",
    scheduledDate: "2025-06-15T10:00:00Z",
    assignedTeam: "Unassigned",
    estimatedDuration: 0.5,
    coordinates: { lat: 40.6892, lng: -74.0445 }, // Themyscira (NYC area)
    serviceType: "liquid-cooled",
  },
  {
    id: "JOB-5432",
    jobType: "Repair",
    status: "Cancelled",
    customerName: "Eve Adams",
    address: "212 Garden St, Eden",
    scheduledDate: "2025-06-12T13:00:00Z",
    assignedTeam: "Team Bravo",
    estimatedDuration: 2,
    coordinates: { lat: 40.7589, lng: -73.9851 }, // Eden (NYC area)
    serviceType: "repair",
  },
  {
    id: "JOB-1234",
    jobType: "Installation",
    status: "Completed",
    customerName: "Frank Miller",
    address: "321 Crime Alley, Gotham",
    scheduledDate: "2025-06-09T08:00:00Z",
    assignedTeam: "Team Alpha",
    estimatedDuration: 4,
    coordinates: { lat: 40.7290, lng: -74.0785 }, // Gotham (NYC area, slightly different from other Gotham address)
    serviceType: "install",
  },
  {
    id: "JOB-2345",
    jobType: "Maintenance",
    status: "On-Hold",
    customerName: "Grace Hopper",
    address: "456 Tech Rd, Silicon Valley",
    scheduledDate: "2025-06-20T15:00:00Z",
    assignedTeam: "Unassigned",
    estimatedDuration: 1,
    coordinates: { lat: 37.3382, lng: -121.8863 }, // Silicon Valley (San Jose, CA)
    serviceType: "liquid-cooled",
  },
  {
    id: "JOB-3456",
    jobType: "Repair",
    status: "Scheduled",
    customerName: "Henry Ford",
    address: "789 Assembly Ln, Detroit",
    scheduledDate: "2025-06-17T09:30:00Z",
    assignedTeam: "Team Bravo",
    estimatedDuration: 2.5,
    coordinates: { lat: 42.3314, lng: -83.0458 }, // Detroit, MI
    serviceType: "air-cooled",
  },
]
