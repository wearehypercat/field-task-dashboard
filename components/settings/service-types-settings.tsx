"use client"

import { useState, useEffect } from "react"
import { ServiceType } from "@/types/settings"
import { useApp } from "@/contexts/app-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Edit2, Plus, Trash2 } from "lucide-react"

export function ServiceTypesSettings() {
  const { serviceTypes, updateServiceTypes } = useApp()
  const [localServiceTypes, setLocalServiceTypes] = useState<ServiceType[]>(serviceTypes)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingServiceType, setEditingServiceType] = useState<ServiceType | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  })

  // Sync local state with context when it changes
  useEffect(() => {
    setLocalServiceTypes(serviceTypes)
  }, [serviceTypes])

  const handleAdd = async () => {
    const newServiceType: ServiceType = {
      id: Date.now().toString(),
      name: formData.name,
      description: formData.description,
      isActive: true,
    }
    const updated = [...localServiceTypes, newServiceType]
    setLocalServiceTypes(updated)
    await updateServiceTypes(updated)
    setIsAddDialogOpen(false)
    resetForm()
  }

  const handleEdit = async () => {
    if (!editingServiceType) return
    
    const updated = localServiceTypes.map(st => 
      st.id === editingServiceType.id 
        ? { ...st, ...formData }
        : st
    )
    setLocalServiceTypes(updated)
    await updateServiceTypes(updated)
    setIsEditDialogOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    const updated = localServiceTypes.filter(st => st.id !== id)
    setLocalServiceTypes(updated)
    await updateServiceTypes(updated)
  }

  const handleToggleActive = async (id: string) => {
    const updated = localServiceTypes.map(st => 
      st.id === id ? { ...st, isActive: !st.isActive } : st
    )
    setLocalServiceTypes(updated)
    await updateServiceTypes(updated)
  }

  const openEditDialog = (serviceType: ServiceType) => {
    setEditingServiceType(serviceType)
    setFormData({
      name: serviceType.name,
      description: serviceType.description || "",
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
    })
    setEditingServiceType(null)
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Service Types</CardTitle>
              <CardDescription>
                Manage the types of services offered
              </CardDescription>
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Service Type
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {localServiceTypes.map((serviceType) => (
              <div
                key={serviceType.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div>
                  <div className="flex items-center space-x-2">
                    <p className="font-medium">{serviceType.name}</p>
                    {!serviceType.isActive && (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </div>
                  {serviceType.description && (
                    <p className="text-sm text-muted-foreground">
                      {serviceType.description}
                    </p>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={serviceType.isActive}
                    onCheckedChange={() => handleToggleActive(serviceType.id)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(serviceType)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(serviceType.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Service Type</DialogTitle>
            <DialogDescription>
              Create a new service type
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., HVAC Repair"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdd} disabled={!formData.name}>
              Add Service Type
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Service Type</DialogTitle>
            <DialogDescription>
              Update service type details
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Input
                id="edit-description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={!formData.name}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}