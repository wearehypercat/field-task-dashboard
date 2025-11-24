"use client"

import { useState } from "react"
import { useApp } from "@/contexts/app-context"
import { useAuth } from "@/contexts/auth-context"
import { JobType } from "@/types/settings"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Edit2, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"

export function JobTypesSettings() {
  const { jobTypes, updateJobTypes } = useApp()
  const { currentOrganization } = useAuth()
  const [localJobTypes, setLocalJobTypes] = useState<JobType[]>(jobTypes)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingJobType, setEditingJobType] = useState<JobType | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    color: "#8b5cf6",
  })

  const handleAdd = async () => {
    if (!currentOrganization) {
      toast.error("No organization context found")
      return
    }

    const newJobType: JobType = {
      id: `JT${Date.now().toString().slice(-8)}`,
      organizationId: currentOrganization.id,
      name: formData.name,
      description: formData.description,
      color: formData.color,
      isActive: true,
      sortOrder: localJobTypes.length,
    }
    const updated = [...localJobTypes, newJobType]
    setLocalJobTypes(updated)

    try {
      await updateJobTypes(updated)
      toast.success("Job type added successfully")
      setIsAddDialogOpen(false)
      resetForm()
    } catch (error) {
      console.error('Error adding job type:', error)
      toast.error("Failed to add job type")
      setLocalJobTypes(localJobTypes) // Revert on error
    }
  }

  const handleEdit = async () => {
    if (!editingJobType) return

    const updated = localJobTypes.map(jt =>
      jt.id === editingJobType.id
        ? { ...jt, ...formData }
        : jt
    )
    setLocalJobTypes(updated)

    try {
      await updateJobTypes(updated)
      toast.success("Job type updated successfully")
      setIsEditDialogOpen(false)
      resetForm()
    } catch (error) {
      console.error('Error updating job type:', error)
      toast.error("Failed to update job type")
      setLocalJobTypes(localJobTypes) // Revert on error
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this job type?')) return

    const updated = localJobTypes.filter(jt => jt.id !== id)
    setLocalJobTypes(updated)

    try {
      await updateJobTypes(updated)
      toast.success("Job type deleted successfully")
    } catch (error) {
      console.error('Error deleting job type:', error)
      toast.error("Failed to delete job type")
      setLocalJobTypes(localJobTypes) // Revert on error
    }
  }

  const handleToggleActive = async (id: string) => {
    const updated = localJobTypes.map(jt =>
      jt.id === id ? { ...jt, isActive: !jt.isActive } : jt
    )
    setLocalJobTypes(updated)

    try {
      await updateJobTypes(updated)
    } catch (error) {
      console.error('Error toggling job type:', error)
      toast.error("Failed to update job type")
      setLocalJobTypes(localJobTypes) // Revert on error
    }
  }

  const openEditDialog = (jobType: JobType) => {
    setEditingJobType(jobType)
    setFormData({
      name: jobType.name,
      description: jobType.description || "",
      color: jobType.color || "#8b5cf6",
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      color: "#8b5cf6",
    })
    setEditingJobType(null)
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Job Types</CardTitle>
              <CardDescription>
                Manage the types of jobs that can be scheduled
              </CardDescription>
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Job Type
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {localJobTypes.map((jobType) => (
              <div
                key={jobType.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center space-x-4">
                  <div
                    className="w-4 h-4 rounded"
                    style={{ backgroundColor: jobType.color }}
                  />
                  <div>
                    <div className="flex items-center space-x-2">
                      <p className="font-medium">{jobType.name}</p>
                      {!jobType.isActive && (
                        <Badge variant="secondary">Inactive</Badge>
                      )}
                    </div>
                    {jobType.description && (
                      <p className="text-sm text-muted-foreground">
                        {jobType.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={jobType.isActive}
                    onCheckedChange={() => handleToggleActive(jobType.id)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(jobType)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(jobType.id)}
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
            <DialogTitle>Add Job Type</DialogTitle>
            <DialogDescription>
              Create a new job type for scheduling
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Installation"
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
            <div className="space-y-2">
              <Label htmlFor="color">Color</Label>
              <div className="flex space-x-2">
                <Input
                  id="color"
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-20"
                />
                <Input
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  placeholder="#8b5cf6"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdd} disabled={!formData.name}>
              Add Job Type
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Job Type</DialogTitle>
            <DialogDescription>
              Update job type details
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
            <div className="space-y-2">
              <Label htmlFor="edit-color">Color</Label>
              <div className="flex space-x-2">
                <Input
                  id="edit-color"
                  type="color"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  className="w-20"
                />
                <Input
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                />
              </div>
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