"use client"

import { useState } from "react"
import { useApp } from "@/contexts/app-context"
import { useAuth } from "@/contexts/auth-context"
import { Team } from "@/types/settings"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Edit2, Plus, Trash2, Users } from "lucide-react"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"

export function TeamsSettings() {
  const { teams, updateTeams, technicians } = useApp()
  const { currentOrganization } = useAuth()
  const [localTeams, setLocalTeams] = useState<Team[]>(teams)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingTeam, setEditingTeam] = useState<Team | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    members: [] as string[],
  })

  const handleAdd = async () => {
    if (!currentOrganization) {
      toast.error("No organization context found")
      return
    }

    const newTeam: Team = {
      id: `TEAM${Date.now().toString().slice(-8)}`,
      organizationId: currentOrganization.id,
      name: formData.name,
      description: formData.description,
      members: formData.members,
      isActive: true,
      sortOrder: localTeams.length,
    }
    const updated = [...localTeams, newTeam]
    setLocalTeams(updated)

    try {
      await updateTeams(updated)
      toast.success("Team added successfully")
      setIsAddDialogOpen(false)
      resetForm()
    } catch (error) {
      console.error('Error adding team:', error)
      toast.error("Failed to add team")
      setLocalTeams(localTeams) // Revert on error
    }
  }

  const handleEdit = async () => {
    if (!editingTeam) return

    const updated = localTeams.map(team =>
      team.id === editingTeam.id
        ? { ...team, ...formData }
        : team
    )
    setLocalTeams(updated)

    try {
      await updateTeams(updated)
      toast.success("Team updated successfully")
      setIsEditDialogOpen(false)
      resetForm()
    } catch (error) {
      console.error('Error updating team:', error)
      toast.error("Failed to update team")
      setLocalTeams(localTeams) // Revert on error
    }
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this team?')) return

    const updated = localTeams.filter(team => team.id !== id)
    setLocalTeams(updated)

    try {
      await updateTeams(updated)
      toast.success("Team deleted successfully")
    } catch (error) {
      console.error('Error deleting team:', error)
      toast.error("Failed to delete team")
      setLocalTeams(localTeams) // Revert on error
    }
  }

  const handleToggleActive = async (id: string) => {
    const updated = localTeams.map(team =>
      team.id === id ? { ...team, isActive: !team.isActive } : team
    )
    setLocalTeams(updated)

    try {
      await updateTeams(updated)
    } catch (error) {
      console.error('Error toggling team:', error)
      toast.error("Failed to update team")
      setLocalTeams(localTeams) // Revert on error
    }
  }

  const handleMemberToggle = (techId: string) => {
    setFormData(prev => ({
      ...prev,
      members: prev.members.includes(techId)
        ? prev.members.filter(id => id !== techId)
        : [...prev.members, techId]
    }))
  }

  const openEditDialog = (team: Team) => {
    setEditingTeam(team)
    setFormData({
      name: team.name,
      description: team.description || "",
      members: team.members,
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      description: "",
      members: [],
    })
    setEditingTeam(null)
  }

  const getTeamMemberNames = (memberIds: string[]) => {
    return memberIds
      .map(id => technicians.find(tech => tech.id === id)?.name)
      .filter(Boolean)
      .join(", ")
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Teams</CardTitle>
              <CardDescription>
                Manage teams and their members
              </CardDescription>
            </div>
            <Button onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Team
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {teams.map((team) => (
              <div
                key={team.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <p className="font-medium">{team.name}</p>
                    {!team.isActive && (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </div>
                  {team.description && (
                    <p className="text-sm text-muted-foreground">
                      {team.description}
                    </p>
                  )}
                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                    <Users className="h-3 w-3" />
                    <span>
                      {team.members.length} members
                      {team.members.length > 0 && `: ${getTeamMemberNames(team.members)}`}
                    </span>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={team.isActive}
                    onCheckedChange={() => handleToggleActive(team.id)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(team)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(team.id)}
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
            <DialogTitle>Add Team</DialogTitle>
            <DialogDescription>
              Create a new team
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Team Delta"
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
              <Label>Team Members</Label>
              <div className="space-y-2 max-h-48 overflow-y-auto border rounded-md p-3">
                {technicians.filter(tech => tech.isActive).map((tech) => (
                  <div key={tech.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`add-${tech.id}`}
                      checked={formData.members.includes(tech.id)}
                      onCheckedChange={() => handleMemberToggle(tech.id)}
                    />
                    <label
                      htmlFor={`add-${tech.id}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      {tech.name}
                    </label>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdd} disabled={!formData.name}>
              Add Team
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Team</DialogTitle>
            <DialogDescription>
              Update team details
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
              <Label>Team Members</Label>
              <div className="space-y-2 max-h-48 overflow-y-auto border rounded-md p-3">
                {technicians.filter(tech => tech.isActive).map((tech) => (
                  <div key={tech.id} className="flex items-center space-x-2">
                    <Checkbox
                      id={`edit-${tech.id}`}
                      checked={formData.members.includes(tech.id)}
                      onCheckedChange={() => handleMemberToggle(tech.id)}
                    />
                    <label
                      htmlFor={`edit-${tech.id}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      {tech.name}
                    </label>
                  </div>
                ))}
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