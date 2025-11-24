"use client"

import { useState, useEffect } from "react"
import { useApp } from "@/contexts/app-context"
import { GeneralSettings } from "@/types/settings"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Clock, Save } from "lucide-react"
import { toast } from "sonner"

export function GeneralSettingsComponent() {
  const { generalSettings, updateGeneralSettings } = useApp()
  const [localSettings, setLocalSettings] = useState<GeneralSettings>(generalSettings)
  const [hasChanges, setHasChanges] = useState(false)

  useEffect(() => {
    setLocalSettings(generalSettings)
    setHasChanges(false)
  }, [generalSettings])

  const handleDurationChange = (value: string) => {
    const duration = parseFloat(value)
    if (duration > 0 && duration <= 24) {
      setLocalSettings({ ...localSettings, defaultJobDuration: duration })
      setHasChanges(true)
    }
  }

  const handleSave = () => {
    updateGeneralSettings(localSettings)
    setHasChanges(false)
    toast.success("General settings saved successfully")
  }

  const handleReset = () => {
    setLocalSettings(generalSettings)
    setHasChanges(false)
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center space-x-2">
          <Clock className="h-5 w-5" />
          <div>
            <CardTitle>General Settings</CardTitle>
            <CardDescription>
              Configure default values for job scheduling
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="default-duration">Default Job Duration (hours)</Label>
          <div className="flex items-center space-x-2">
            <Input
              id="default-duration"
              type="number"
              min="0.5"
              max="24"
              step="0.5"
              value={localSettings.defaultJobDuration}
              onChange={(e) => handleDurationChange(e.target.value)}
              className="w-32"
            />
            <span className="text-sm text-muted-foreground">hours</span>
          </div>
          <p className="text-sm text-muted-foreground">
            This duration will be used as the default when creating new jobs. 
            It can be changed on a per-job basis during job creation.
          </p>
        </div>

        {hasChanges && (
          <div className="flex items-center justify-between p-4 border rounded-lg bg-muted/50">
            <p className="text-sm text-muted-foreground">
              You have unsaved changes
            </p>
            <div className="flex space-x-2">
              <Button variant="outline" size="sm" onClick={handleReset}>
                Reset
              </Button>
              <Button size="sm" onClick={handleSave}>
                <Save className="h-4 w-4 mr-2" />
                Save Changes
              </Button>
            </div>
          </div>
        )}

        <div className="rounded-lg border p-4 bg-muted/50">
          <h4 className="font-medium mb-2">Settings Info</h4>
          <ul className="text-sm space-y-1 text-muted-foreground">
            <li>• Default duration applies to all new jobs created</li>
            <li>• Duration can be overridden during job creation</li>
            <li>• Changes take effect immediately for new jobs</li>
            <li>• Existing jobs are not affected by duration changes</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  )
}
