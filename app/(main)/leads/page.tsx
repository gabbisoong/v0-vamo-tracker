"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/hooks/useAuth"
import { useWorkspace } from "@/hooks/useWorkspace"
import { useAppStore, type Lead } from "@/lib/store"
import { getWorkspaceLeads, type LeadWithOwner } from "@/lib/supabase/db"
import type { Lead as DbLead } from "@/lib/supabase/types"
import { CheckCircle2, Loader2, Plus, Trophy, Users, User } from "lucide-react"
import { useMemo, useState, useEffect } from "react"
import posthog from "posthog-js"

const relationshipLabels = {
  "know-well": "Know them well",
  "talked-once": "Talked once",
  "dont-know": "Don't know them",
}

const stageLabels = {
  "setup-call": "Set up call",
  discovery: "Discovery call",
  demo: "Demo",
  pricing: "Pricing call",
  secured: "Secured",
  "did-not-close": "Did not close",
}

// Extended lead type with owner info for team view
type TeamLead = Lead & {
  ownerName?: string;
  ownerId?: string;
}

// Map DB lead to store lead format
function mapDbLeadToLead(dbLead: DbLead): Lead {
  return {
    id: dbLead.id,
    name: dbLead.name,
    relationship: dbLead.relationship as Lead["relationship"],
    reason: dbLead.reason ?? "",
    stage: dbLead.stage as Lead["stage"],
  }
}

// Map workspace lead with owner info
function mapWorkspaceLeadToTeamLead(dbLead: LeadWithOwner): TeamLead {
  return {
    id: dbLead.id,
    name: dbLead.name,
    relationship: dbLead.relationship as Lead["relationship"],
    reason: dbLead.reason ?? "",
    stage: dbLead.stage as Lead["stage"],
    ownerName: dbLead.profiles?.name ?? "Unknown",
    ownerId: dbLead.user_id,
  }
}

type ViewMode = "my" | "team"

export default function LeadsPage() {
  const { user } = useAuth()
  const { workspace, members } = useWorkspace()
  const { leads: myLeads, addLead, updateLead } = useAppStore()
  const [viewMode, setViewMode] = useState<ViewMode>("my")
  const [teamLeads, setTeamLeads] = useState<TeamLead[]>([])
  const [loadingTeamLeads, setLoadingTeamLeads] = useState(false)
  const [isAddingLead, setIsAddingLead] = useState(false)
  const [editingLead, setEditingLead] = useState<Lead | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    relationship: "know-well" as Lead["relationship"],
    reason: "",
    stage: "setup-call" as Lead["stage"],
  })

  // Fetch team leads when switching to team view
  useEffect(() => {
    async function loadTeamLeads() {
      if (viewMode !== "team" || !workspace?.id) return

      setLoadingTeamLeads(true)
      try {
        const data = await getWorkspaceLeads(workspace.id)
        setTeamLeads(data.map(mapWorkspaceLeadToTeamLead))
      } catch (err) {
        console.error("Failed to load team leads:", err)
        posthog.captureException(err, {
          action: "load team leads",
          workspace_id: workspace.id,
        })
      } finally {
        setLoadingTeamLeads(false)
      }
    }

    void loadTeamLeads()
  }, [viewMode, workspace?.id])

  // Use appropriate leads based on view mode
  const leads = viewMode === "my" ? myLeads : teamLeads
  const isTeamMember = members.length > 1

  const securedLeads = leads.filter((l) => l.stage === "secured")
  const allSecured = securedLeads.length === 10

  const statistics = useMemo(() => {
    const totalLeads = leads.length
    const securedCount = leads.filter((l) => l.stage === "secured").length
    const lostCount = leads.filter((l) => l.stage === "did-not-close").length
    const closedDeals = securedCount + lostCount

    const winRate = closedDeals > 0 ? Math.round((securedCount / closedDeals) * 100) : 0

    const overallConversionRate = totalLeads > 0 ? Math.round((securedCount / totalLeads) * 100) : 0

    const goalProgress = Math.round((securedCount / 10) * 100)

    const relationshipBreakdown = {
      "know-well":
        totalLeads > 0
          ? Math.round((leads.filter((l) => l.relationship === "know-well").length / totalLeads) * 100)
          : 0,
      "talked-once":
        totalLeads > 0
          ? Math.round((leads.filter((l) => l.relationship === "talked-once").length / totalLeads) * 100)
          : 0,
      "dont-know":
        totalLeads > 0
          ? Math.round((leads.filter((l) => l.relationship === "dont-know").length / totalLeads) * 100)
          : 0,
    }

    const relationshipConversion: Record<string, number> = {}
    const relationshipTypes: Lead["relationship"][] = ["know-well", "talked-once", "dont-know"]
    relationshipTypes.forEach((rel) => {
      const leadsWithRelationship = leads.filter((l) => l.relationship === rel)
      const securedWithRelationship = leadsWithRelationship.filter((l) => l.stage === "secured").length
      relationshipConversion[rel] =
        leadsWithRelationship.length > 0
          ? Math.round((securedWithRelationship / leadsWithRelationship.length) * 100)
          : 0
    })

    const stageDistribution: Record<string, number> = {}
    const stageTypes: Lead["stage"][] = ["setup-call", "discovery", "demo", "pricing", "secured", "did-not-close"]
    stageTypes.forEach((stage) => {
      const leadsAtStage = leads.filter((l) => l.stage === stage).length
      stageDistribution[stage] = totalLeads > 0 ? Math.round((leadsAtStage / totalLeads) * 100) : 0
    })

    return {
      winRate,
      overallConversionRate,
      goalProgress,
      relationshipBreakdown,
      relationshipConversion,
      stageDistribution,
    }
  }, [leads])

  const handleSaveLead = () => {
    if (!formData.name.trim()) return

    if (editingLead) {
      // Track lead stage update if stage changed
      if (editingLead.stage !== formData.stage) {
        posthog.capture("lead_stage_updated", {
          lead_name: formData.name,
          previous_stage: editingLead.stage,
          new_stage: formData.stage,
          relationship_type: formData.relationship,
          is_secured: formData.stage === "secured",
          is_lost: formData.stage === "did-not-close",
        })
      }
      updateLead(editingLead.id, formData)
    } else {
      addLead(formData)

      // Track lead added event
      posthog.capture("lead_added", {
        relationship_type: formData.relationship,
        initial_stage: formData.stage,
        has_reason: !!formData.reason.trim(),
      })
    }

    setFormData({
      name: "",
      relationship: "know-well",
      reason: "",
      stage: "setup-call",
    })
    setEditingLead(null)
    setIsAddingLead(false)
  }

  const handleOpenAddDialog = () => {
    setEditingLead(null)
    setFormData({
      name: "",
      relationship: "know-well",
      reason: "",
      stage: "setup-call",
    })
    setIsAddingLead(true)
  }

  const handleEditLead = (lead: Lead) => {
    setEditingLead(lead)
    setFormData({
      name: lead.name,
      relationship: lead.relationship,
      reason: lead.reason,
      stage: lead.stage,
    })
    setIsAddingLead(true)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold font-serif mb-3">
                {viewMode === "my" ? "Your Leads" : "Team Leads"}
              </h1>
              <p className="text-lg text-muted-foreground">
                {viewMode === "my"
                  ? "Track your journey to 10 paying customers"
                  : "View all leads from your workspace"}
              </p>
            </div>

            {/* View mode toggle - only show if user has teammates */}
            {isTeamMember && (
              <div className="flex rounded-lg border border-border overflow-hidden">
                <button
                  onClick={() => setViewMode("my")}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                    viewMode === "my"
                      ? "bg-emerald-600 text-white"
                      : "bg-background text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  <User className="h-4 w-4" />
                  My Leads
                </button>
                <button
                  onClick={() => setViewMode("team")}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                    viewMode === "team"
                      ? "bg-emerald-600 text-white"
                      : "bg-background text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  <Users className="h-4 w-4" />
                  Team Leads
                </button>
              </div>
            )}
          </div>
        </div>

        {leads.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-8">
            <Card className="text-center">
              <CardHeader className="pb-3">
                <CardDescription className="text-xs">Win Rate</CardDescription>
                <CardTitle className="text-3xl font-bold text-emerald-600">{statistics.winRate}%</CardTitle>
              </CardHeader>
            </Card>
            <Card className="text-center">
              <CardHeader className="pb-3">
                <CardDescription className="text-xs">Overall Conversion</CardDescription>
                <CardTitle className="text-3xl font-bold text-blue-600">{statistics.overallConversionRate}%</CardTitle>
              </CardHeader>
            </Card>
            <Card className="text-center">
              <CardHeader className="pb-3">
                <CardDescription className="text-xs">Progress to Goal</CardDescription>
                <CardTitle className="text-3xl font-bold text-purple-600">{statistics.goalProgress}%</CardTitle>
              </CardHeader>
            </Card>
          </div>
        )}

        <Card className="mb-8 bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-950/30 dark:to-teal-950/30 border-2 border-emerald-200 dark:border-emerald-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-6 w-6 text-emerald-600" />
              Customer Progress
            </CardTitle>
            <CardDescription>{securedLeads.length}/10 customers secured</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-5 md:grid-cols-10 gap-3 mb-6">
              {Array.from({ length: 10 }, (_, i) => {
                const customer = securedLeads[i]
                return (
                  <div
                    key={i}
                    className={`aspect-square rounded-xl flex items-center justify-center text-sm font-semibold transition-all ${
                      customer
                        ? "bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg scale-105"
                        : "bg-gray-100 dark:bg-gray-800 text-gray-400"
                    }`}
                    title={customer?.name}
                  >
                    {customer ? <CheckCircle2 className="h-6 w-6" /> : i + 1}
                  </div>
                )
              })}
            </div>

            {allSecured && (
              <Button
                size="lg"
                className="w-full bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-white font-bold text-lg shadow-xl"
                onClick={() => {
                  posthog.capture("reward_claim_attempted", {
                    secured_customers_count: securedLeads.length,
                    total_leads_count: leads.length,
                    win_rate: statistics.winRate,
                  })
                }}
              >
                SUBMIT TO GET $100K REWARD
              </Button>
            )}
          </CardContent>
        </Card>

        <div className="mb-6">
          <Dialog open={isAddingLead} onOpenChange={setIsAddingLead}>
            {viewMode === "my" && (
              <DialogTrigger asChild>
                <Button size="lg" className="bg-gradient-to-r from-emerald-600 to-teal-600 cursor-pointer" onClick={handleOpenAddDialog}>
                  <Plus className="h-5 w-5 mr-2" />
                  Add New Lead
                </Button>
              </DialogTrigger>
            )}
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>{editingLead ? "Edit Lead" : "Add New Lead"}</DialogTitle>
                <DialogDescription>
                  {editingLead
                    ? "Update lead information"
                    : "Add a potential customer to track through your sales process"}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Customer name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="relationship">Relationship</Label>
                  <Select
                    value={formData.relationship}
                    onValueChange={(value) => setFormData({ ...formData, relationship: value as Lead["relationship"] })}
                  >
                    <SelectTrigger id="relationship">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="know-well">Know them well</SelectItem>
                      <SelectItem value="talked-once">Talked once</SelectItem>
                      <SelectItem value="dont-know">Don't know them</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="reason">Why are they a potential lead?</Label>
                  <Textarea
                    id="reason"
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    placeholder="What makes them a good fit for your product?"
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stage">Stage</Label>
                  <Select
                    value={formData.stage}
                    onValueChange={(value) => setFormData({ ...formData, stage: value as Lead["stage"] })}
                  >
                    <SelectTrigger id="stage">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="setup-call">Set up call</SelectItem>
                      <SelectItem value="discovery">Discovery call</SelectItem>
                      <SelectItem value="demo">Demo</SelectItem>
                      <SelectItem value="pricing">Pricing call</SelectItem>
                      <SelectItem value="secured">Secured</SelectItem>
                      <SelectItem value="did-not-close">Did not close</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={handleSaveLead} className="w-full cursor-pointer" disabled={!formData.name.trim()}>
                  {editingLead ? "Save Changes" : "Add Lead"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {loadingTeamLeads ? (
          <Card className="p-12 text-center">
            <Loader2 className="h-12 w-12 animate-spin text-emerald-600 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">Loading team leads...</h3>
            <p className="text-muted-foreground">Fetching leads from your workspace</p>
          </Card>
        ) : leads.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="text-6xl mb-4">{viewMode === "my" ? "🎯" : "👥"}</div>
            <h3 className="text-xl font-semibold mb-2">
              {viewMode === "my" ? "No leads yet" : "No team leads yet"}
            </h3>
            <p className="text-muted-foreground">
              {viewMode === "my"
                ? "Add your first potential customer to start tracking your progress"
                : "Your team hasn't added any leads yet"}
            </p>
          </Card>
        ) : (
          <div className="bg-card border border-border rounded-2xl overflow-hidden">
            <div className={`grid gap-4 px-6 py-3 bg-muted/50 border-b text-sm font-medium text-muted-foreground ${viewMode === "team" ? "grid-cols-12" : "grid-cols-12"}`}>
              <div className={viewMode === "team" ? "col-span-2" : "col-span-2"}>Name</div>
              {viewMode === "team" && <div className="col-span-2">Owner</div>}
              <div className={viewMode === "team" ? "col-span-2" : "col-span-2"}>Relationship</div>
              <div className={viewMode === "team" ? "col-span-3" : "col-span-4"}>Reason</div>
              <div className="col-span-2">Stage</div>
              <div className="col-span-1 text-right">Conv %</div>
            </div>

            <div className="divide-y">
              {leads.map((lead) => {
                const teamLead = lead as TeamLead
                const isOwnLead = viewMode === "my" || teamLead.ownerId === user?.id
                const canEdit = isOwnLead

                return (
                  <div
                    key={lead.id}
                    onClick={() => canEdit && handleEditLead(lead)}
                    className={`grid grid-cols-12 gap-4 px-6 py-4 items-center transition-colors ${
                      canEdit ? "hover:bg-muted/30 cursor-pointer" : "cursor-default"
                    } ${
                      lead.stage === "secured"
                        ? "bg-gradient-to-r from-emerald-50/50 to-teal-50/50 dark:from-emerald-950/30 dark:to-teal-950/30"
                        : ""
                    }`}
                  >
                    <div className={viewMode === "team" ? "col-span-2" : "col-span-2"}>
                      <div className="font-semibold flex items-center gap-2">
                        {lead.name}
                        {lead.stage === "secured" && <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                      </div>
                    </div>

                    {viewMode === "team" && (
                      <div className="col-span-2">
                        <span className={`text-sm ${isOwnLead ? "text-emerald-600 font-medium" : "text-muted-foreground"}`}>
                          {isOwnLead ? "You" : teamLead.ownerName}
                        </span>
                      </div>
                    )}

                    <div className={viewMode === "team" ? "col-span-2" : "col-span-2"}>
                      <span className="text-sm text-muted-foreground">{relationshipLabels[lead.relationship]}</span>
                    </div>

                    <div className={viewMode === "team" ? "col-span-3" : "col-span-4"}>
                      <p className="text-sm text-foreground line-clamp-2">{lead.reason}</p>
                    </div>

                    <div className="col-span-2" onClick={(e) => e.stopPropagation()}>
                      {canEdit ? (
                        <Select
                          value={lead.stage}
                          onValueChange={(value) => {
                            const newStage = value as Lead["stage"]
                            if (lead.stage !== newStage) {
                              posthog.capture("lead_stage_updated", {
                                lead_name: lead.name,
                                previous_stage: lead.stage,
                                new_stage: newStage,
                                relationship_type: lead.relationship,
                                is_secured: newStage === "secured",
                                is_lost: newStage === "did-not-close",
                              })
                            }
                            updateLead(lead.id, { stage: newStage })
                          }}
                        >
                          <SelectTrigger className="h-9">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="setup-call">Set up call</SelectItem>
                            <SelectItem value="discovery">Discovery call</SelectItem>
                            <SelectItem value="demo">Demo</SelectItem>
                            <SelectItem value="pricing">Pricing call</SelectItem>
                            <SelectItem value="secured">Secured ✅</SelectItem>
                            <SelectItem value="did-not-close">Did not close</SelectItem>
                          </SelectContent>
                        </Select>
                      ) : (
                        <span className="text-sm text-muted-foreground">{stageLabels[lead.stage]}</span>
                      )}
                    </div>

                    <div className="col-span-1 text-right">
                      <span
                        className={`text-sm font-semibold ${
                          statistics.relationshipConversion[lead.relationship] >= 70
                            ? "text-emerald-600"
                            : statistics.relationshipConversion[lead.relationship] >= 40
                              ? "text-yellow-600"
                              : statistics.relationshipConversion[lead.relationship] >= 20
                                ? "text-orange-600"
                                : "text-red-600"
                        }`}
                      >
                        {statistics.relationshipConversion[lead.relationship]}%
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
