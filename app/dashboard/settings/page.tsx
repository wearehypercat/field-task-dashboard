"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { GeneralSettingsComponent } from "@/components/settings/general-settings"
import { JobTypesSettings } from "@/components/settings/job-types-settings"
import { ServiceTypesSettings } from "@/components/settings/service-types-settings"
import { TeamsSettings } from "@/components/settings/teams-settings"
import { TechniciansSettings } from "@/components/settings/technicians-settings"
import { PrioritiesSettings } from "@/components/settings/priorities-settings"

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground">
          Manage job types, teams, technicians, and other system settings.
        </p>
      </div>

      <Tabs defaultValue="general" className="space-y-4">
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="job-types">Job Types</TabsTrigger>
          <TabsTrigger value="service-types">Service Types</TabsTrigger>
          <TabsTrigger value="teams">Teams</TabsTrigger>
          <TabsTrigger value="technicians">Technicians</TabsTrigger>
          <TabsTrigger value="priorities">Priorities</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="space-y-4">
          <GeneralSettingsComponent />
        </TabsContent>

        <TabsContent value="job-types" className="space-y-4">
          <JobTypesSettings />
        </TabsContent>

        <TabsContent value="service-types" className="space-y-4">
          <ServiceTypesSettings />
        </TabsContent>

        <TabsContent value="teams" className="space-y-4">
          <TeamsSettings />
        </TabsContent>

        <TabsContent value="technicians" className="space-y-4">
          <TechniciansSettings />
        </TabsContent>

        <TabsContent value="priorities" className="space-y-4">
          <PrioritiesSettings />
        </TabsContent>
      </Tabs>
    </div>
  )
}