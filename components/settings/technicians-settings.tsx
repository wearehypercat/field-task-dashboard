"use client"

import { useState, useEffect } from "react"
import { Technician } from "@/types/settings"
import { useApp } from "@/contexts/app-context"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Edit2, Plus, Trash2, Mail, Phone, Users, Palette } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TECHNICIAN_COLORS } from "@/lib/color-utils"

// Predefined skills list as requested
const predefinedSkills = [
  "Installer",
  "air cooled service tech",
  "liquid cooled service tech",
  "Setter",
  "air cooled repair",
  "emergency"
]

// Use the predefined color palette from utils
const technicianColors = TECHNICIAN_COLORS

export function TechniciansSettings() {
  const { technicians, addUser, updateUser, deleteUser, users, teams } = useApp()
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingTechnician, setEditingTechnician] = useState<Technician | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    teamId: "",
    skills: [] as string[],
    color: technicianColors[0],
  })
  const [selectedSkill, setSelectedSkill] = useState("")
  const [newTaskName, setNewTaskName] = useState("")
  const [isAddTaskDialogOpen, setIsAddTaskDialogOpen] = useState(false)
  const [customSkills, setCustomSkills] = useState<string[]>([])

  // Load saved custom skills from localStorage on mount
  useEffect(() => {
    const savedSkills = localStorage.getItem('customSkills')
    if (savedSkills) {
      try {
        setCustomSkills(JSON.parse(savedSkills))
      } catch (e) {
        console.error('Error loading saved skills:', e)
      }
    }
  }, [])

  // Auto-save custom skills to localStorage
  useEffect(() => {
    localStorage.setItem('customSkills', JSON.stringify(customSkills))
  }, [customSkills])

  const handleAdd = async () => {
    // Get organization ID from first user, or use a default
    const organizationId = users.length > 0 ? users[0].organizationId : 'default-org'

    await addUser({
      name: formData.name,
      email: formData.email || '',
      phone: formData.phone,
      color: formData.color,
      isActive: true,
      role: 'technician',
      organizationId,
    })
    setIsAddDialogOpen(false)
    resetForm()
  }

  const handleEdit = async () => {
    if (!editingTechnician) return

    await updateUser(editingTechnician.id, {
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      color: formData.color,
    })
    setIsEditDialogOpen(false)
    resetForm()
  }

  const handleDelete = async (id: string) => {
    await deleteUser(id)
  }

  const handleToggleActive = async (id: string) => {
    const technician = technicians.find(tech => tech.id === id)
    if (technician) {
      await updateUser(id, { isActive: !technician.isActive })
    }
  }

  const handleAddSkill = () => {
    if (selectedSkill && !formData.skills.includes(selectedSkill)) {
      setFormData({ ...formData, skills: [...formData.skills, selectedSkill] })
      setSelectedSkill("")
    }
  }

  const handleRemoveSkill = (skill: string) => {
    setFormData({ ...formData, skills: formData.skills.filter(s => s !== skill) })
  }

  const openEditDialog = (technician: Technician) => {
    setEditingTechnician(technician)
    setFormData({
      name: technician.name,
      email: technician.email || "",
      phone: technician.phone || "",
      teamId: technician.teamId || "",
      skills: technician.skills || [],
      color: technician.color || technicianColors[0],
    })
    setIsEditDialogOpen(true)
  }

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      teamId: "",
      skills: [],
      color: technicianColors[0],
    })
    setSelectedSkill("")
    setEditingTechnician(null)
  }

  const handleAddNewTask = () => {
    if (newTaskName.trim() && !predefinedSkills.includes(newTaskName.trim()) && !customSkills.includes(newTaskName.trim())) {
      setCustomSkills([...customSkills, newTaskName.trim()])
      setNewTaskName("")
      setIsAddTaskDialogOpen(false)
    }
  }

  const getAllSkills = () => {
    return [...predefinedSkills, ...customSkills]
  }

  const getTeamName = (teamId?: string) => {
    if (!teamId) return "Unassigned"
    return teams.find(team => team.id === teamId)?.name || "Unknown Team"
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Technicians</CardTitle>
              <CardDescription>
                Manage technicians and their details
              </CardDescription>
            </div>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => setIsAddTaskDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                New Task/Skill
              </Button>
              <Button onClick={() => setIsAddDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Technician
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Teams Overview Section */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-3">All Teams</h3>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {teams.map((team) => {
                const teamTechnicians = technicians.filter(tech => tech.teamId === team.id && tech.isActive)
                return (
                  <Card key={team.id} className={`p-4 ${!team.isActive ? 'opacity-60' : ''}`}>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{team.name}</h4>
                      <Badge variant={team.isActive ? "default" : "secondary"}>
                        {team.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">{team.description}</p>
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        {teamTechnicians.length} technician{teamTechnicians.length !== 1 ? 's' : ''}
                      </span>
                      <div className="flex -space-x-1">
                        {teamTechnicians.slice(0, 3).map((tech) => (
                          <div
                            key={tech.id}
                            className="w-6 h-6 rounded-full text-white text-xs flex items-center justify-center border-2 border-background"
                            style={{ backgroundColor: tech.color || technicianColors[0] }}
                            title={tech.name}
                          >
                            {tech.name.split(' ').map(n => n[0]).join('')}
                          </div>
                        ))}
                        {teamTechnicians.length > 3 && (
                          <div className="w-6 h-6 rounded-full bg-muted text-muted-foreground text-xs flex items-center justify-center border-2 border-background">
                            +{teamTechnicians.length - 3}
                          </div>
                        )}
                      </div>
                    </div>
                  </Card>
                )
              })}
            </div>
          </div>

          <div className="border-t pt-6">
            <h3 className="text-lg font-semibold mb-4">Technicians</h3>
            <div className="space-y-4">
            {technicians.map((technician) => (
              <div
                key={technician.id}
                className="flex items-center justify-between p-4 border rounded-lg"
              >
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <div
                      className="w-4 h-4 rounded-full border-2 border-gray-200"
                      style={{ backgroundColor: technician.color || technicianColors[0] }}
                      title="Technician Color"
                    />
                    <p className="font-medium">{technician.name}</p>
                    {!technician.isActive && (
                      <Badge variant="secondary">Inactive</Badge>
                    )}
                  </div>
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                    {technician.email && (
                      <div className="flex items-center space-x-1">
                        <Mail className="h-3 w-3" />
                        <span>{technician.email}</span>
                      </div>
                    )}
                    {technician.phone && (
                      <div className="flex items-center space-x-1">
                        <Phone className="h-3 w-3" />
                        <span>{technician.phone}</span>
                      </div>
                    )}
                    <div className="flex items-center space-x-1">
                      <Users className="h-3 w-3" />
                      <span>{getTeamName(technician.teamId)}</span>
                    </div>
                  </div>
                  {technician.skills && technician.skills.length > 0 && (
                    <div className="flex items-center space-x-1 mt-1">
                      {technician.skills.map(skill => (
                        <Badge key={skill} variant="outline" className="text-xs">
                          {skill}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={technician.isActive}
                    onCheckedChange={() => handleToggleActive(technician.id)}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => openEditDialog(technician)}
                  >
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDelete(technician.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
          </div>
        </CardContent>
      </Card>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-md max-h-[calc(100vh-4rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Technician</DialogTitle>
            <DialogDescription>
              Create a new technician
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="John Doe"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="john@company.com"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="(555) 123-4567"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="team">Team</Label>
              <Select value={formData.teamId} onValueChange={(value) => setFormData({ ...formData, teamId: value })}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a team" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="no-team">No Team</SelectItem>
                  {teams.filter(team => team.isActive).map(team => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Skills</Label>
              <div className="flex space-x-2">
                <Select value={selectedSkill} onValueChange={setSelectedSkill}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select a skill" />
                  </SelectTrigger>
                  <SelectContent>
                    {getAllSkills().map(skill => (
                      <SelectItem key={skill} value={skill}>
                        {skill}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" variant="outline" onClick={handleAddSkill} disabled={!selectedSkill}>
                  Add Skill
                </Button>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {formData.skills.map(skill => (
                  <Badge
                    key={skill}
                    variant="secondary"
                    className="cursor-pointer"
                    onClick={() => handleRemoveSkill(skill)}
                  >
                    {skill} ×
                  </Badge>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Technician Color</Label>
              <div className="flex flex-wrap gap-2">
                {technicianColors.map(color => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full border-2 ${formData.color === color ? 'border-black' : 'border-gray-300'}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setFormData({ ...formData, color })}
                    title={`Select ${color}`}
                  />
                ))}
              </div>
              <p className="text-sm text-muted-foreground">Selected color: {formData.color}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAdd} disabled={!formData.name}>
              Add Technician
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md max-h-[calc(100vh-4rem)] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Technician</DialogTitle>
            <DialogDescription>
              Update technician details
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Name *</Label>
              <Input
                id="edit-name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-email">Email</Label>
              <Input
                id="edit-email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-phone">Phone</Label>
              <Input
                id="edit-phone"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-team">Team</Label>
              <Select value={formData.teamId} onValueChange={(value) => setFormData({ ...formData, teamId: value })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="no-team">No Team</SelectItem>
                  {teams.filter(team => team.isActive).map(team => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Skills</Label>
              <div className="flex space-x-2">
                <Select value={selectedSkill} onValueChange={setSelectedSkill}>
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select a skill" />
                  </SelectTrigger>
                  <SelectContent>
                    {getAllSkills().map(skill => (
                      <SelectItem key={skill} value={skill}>
                        {skill}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button type="button" variant="outline" onClick={handleAddSkill} disabled={!selectedSkill}>
                  Add Skill
                </Button>
              </div>
              <div className="flex flex-wrap gap-1 mt-2">
                {formData.skills.map(skill => (
                  <Badge
                    key={skill}
                    variant="secondary"
                    className="cursor-pointer"
                    onClick={() => handleRemoveSkill(skill)}
                  >
                    {skill} ×
                  </Badge>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <Label>Technician Color</Label>
              <div className="flex flex-wrap gap-2">
                {technicianColors.map(color => (
                  <button
                    key={color}
                    type="button"
                    className={`w-8 h-8 rounded-full border-2 ${formData.color === color ? 'border-black' : 'border-gray-300'}`}
                    style={{ backgroundColor: color }}
                    onClick={() => setFormData({ ...formData, color })}
                    title={`Select ${color}`}
                  />
                ))}
              </div>
              <p className="text-sm text-muted-foreground">Selected color: {formData.color}</p>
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

      {/* Add New Task Dialog */}
      <Dialog open={isAddTaskDialogOpen} onOpenChange={setIsAddTaskDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Task/Skill</DialogTitle>
            <DialogDescription>
              Create a new task or skill that can be assigned to technicians
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-task-name">Task/Skill Name *</Label>
              <Input
                id="new-task-name"
                value={newTaskName}
                onChange={(e) => setNewTaskName(e.target.value)}
                placeholder="e.g., Advanced Diagnostics, Commercial Install"
              />
            </div>
            <div className="p-4 bg-muted/50 rounded-md">
              <h4 className="text-sm font-medium mb-2">Current Skills/Tasks:</h4>
              <div className="flex flex-wrap gap-1">
                {[...predefinedSkills, ...customSkills].map(skill => (
                  <Badge key={skill} variant="outline" className="text-xs">
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddTaskDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleAddNewTask}
              disabled={!newTaskName.trim() || predefinedSkills.includes(newTaskName.trim()) || customSkills.includes(newTaskName.trim())}
            >
              Add Task/Skill
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}