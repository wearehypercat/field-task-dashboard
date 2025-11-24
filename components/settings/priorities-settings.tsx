"use client"

import { useState, useEffect } from "react"
import { Priority } from "@/types/settings"
import { useApp } from "@/contexts/app-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Edit2, Plus, Trash2 } from "lucide-react"

export function PrioritiesSettings() {
  const { priorities, updatePriorities } = useApp()
  const [localPriorities, setLocalPriorities] = useState<Priority[]>(priorities)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingPriority, setEditingPriority] = useState<Priority | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    level: 1,
    color: "#3b82f6",
    description: "",
  })

  // Sync local state with context when it changes
  useEffect(() => {
    setLocalPriorities(priorities)
  }, [priorities])

  const handleAdd = async () => {
    const newPriority: Priority = {
      id: Date.now().toString(),
      name: formData.name,
      level: formData.level,
      color: formData.color,
      description: formData.description,
    }
    const updated = [...localPriorities, newPriority].sort((a, b) => a.level - b.level)
    setLocalPriorities(updated)
    await updatePriorities(updated)
    setIsAddDialogOpen(false)
    resetForm()
  }

  const handleEdit = async () => {
    if (!editingPriority) return
    
    const updated = localPriorities.map(p => 
      p.id === editingPriority.id 
        ? { ...p, ...formData }
        : p
    ).sort((a, b) => a.level - b.level)
    setLocalPriorities(updated)
    await updatePriorities(updated)
    setIsEditDialogOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    const updated = localPriorities.filter(p => p.id !== id)
    setLocalPriorities(updated)
    await updatePriorities(updated)
  }

  const openEditDialog = (priority: Priority) => {
    setEditingPriority(priority)
    setFormData({
      name: priority.name,
      level: priority.level,
      color: priority.color,
      description: priority.description || "",
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      level: 1,
      color: "#3b82f6",
      description: "",
    })
    setEditingPriority(null)
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Priorities</CardTitle>
              <CardDescription>
                Manage job priority levels
              </CardDescription>
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Priority
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {localPriorities.map((priority) => (
              <div
                key={priority.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="flex items-center space-x-4">
                  <Badge
                    style={{ backgroundColor: priority.color, color: 'white' }}
                    className="font-medium"
                  >
                    Level {priority.level}
                  </Badge>
                  <div>
                    <p className="font-medium">{priority.name}</p>
                    {priority.description && (
                      <p className="text-sm text-muted-foreground">
                        {priority.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(priority)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(priority.id)}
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
            <DialogTitle>Add Priority</DialogTitle>
            <DialogDescription>
              Create a new priority level
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Critical"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="level">Priority Level</Label>
              <Input
                id="level"
                type="number"
                min="1"
                max="10"
                value={formData.level}
                onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value) || 1 })}
              />
              <p className="text-sm text-muted-foreground">
                Lower numbers have higher priority
              </p>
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
                  placeholder="#3b82f6"
                />
              </div>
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
              Add Priority
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Priority</DialogTitle>
            <DialogDescription>
              Update priority details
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
              <Label htmlFor="edit-level">Priority Level</Label>
              <Input
                id="edit-level"
                type="number"
                min="1"
                max="10"
                value={formData.level}
                onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value) || 1 })}
              />
              <p className="text-sm text-muted-foreground">
                Lower numbers have higher priority
              </p>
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