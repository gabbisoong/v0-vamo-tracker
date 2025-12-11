"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/hooks/useAuth"
import { useAppStore } from "@/lib/store"
import { uploadEvidenceImage } from "@/lib/supabase/storage"
import { Camera, FileText, ImageIcon, Lightbulb, LinkIcon, Loader2, Upload } from "lucide-react"
import posthog from "posthog-js"
import { useState } from "react"

const evidenceTypes = [
  { type: "text" as const, label: "Text Note", icon: FileText },
  { type: "image" as const, label: "Image", icon: ImageIcon },
  { type: "link" as const, label: "Link", icon: LinkIcon },
  { type: "screenshot" as const, label: "Screenshot", icon: Camera },
  { type: "note" as const, label: "Shower Thought", icon: Lightbulb },
]

export default function DiaryPage() {
  const { addEvidence, lastCommitDate, dailyTaskCompleted } = useAppStore()
  const { user } = useAuth()
  const { toast } = useToast()
  const [selectedType, setSelectedType] = useState<"text" | "image" | "link" | "screenshot" | "note">("text")
  const [content, setContent] = useState("")
  const [imageFile, setImageFile] = useState<File | null>(null)
  const [imagePreview, setImagePreview] = useState<string>("")
  const [isUploading, setIsUploading] = useState(false)

  // Use local date format "YYYY-MM-DD" to match DB DATE type
  // Note: using local date components to avoid timezone issues with toISOString()
  const now = new Date()
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
  const hasCommittedToday = lastCommitDate === today

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!content.trim() && !imageFile) return
    if (!user) return

    const wasAlreadyCompleted = dailyTaskCompleted
    let evidenceContent = content

    // Upload image to Supabase Storage if present
    if (imageFile && (selectedType === "image" || selectedType === "screenshot")) {
      setIsUploading(true)
      try {
        const uploadType = selectedType === "screenshot" ? "screenshot" : "image"
        const result = await uploadEvidenceImage(user.id, imageFile, uploadType)
        evidenceContent = result.url
      } catch (error) {
        toast({
          title: "Upload Failed",
          description: error instanceof Error ? error.message : "Failed to upload image",
          variant: "destructive",
        })
        posthog.captureException(error, {
          action: 'submit diary entry',
          route: 'lead-management',
          routeGroup: 'main',
          user,
          type: selectedType,
          content,
        })
        setIsUploading(false)
        return
      }
      setIsUploading(false)
    }

    try {
      await addEvidence({
        type: selectedType,
        content: evidenceContent,
        date: today, // "YYYY-MM-DD" format using local date
      })

      // Track evidence submission
      posthog.capture("evidence_submitted", {
        evidence_type: selectedType,
        is_first_today: !wasAlreadyCompleted,
        has_image: !!imageFile,
        content_length: evidenceContent.length,
      })

      if (!wasAlreadyCompleted) {
        toast({
          title: "Daily Task Complete!",
          description: "You earned 10 🍍 pineapples for today's evidence + 2 🍍 for your streak!",
        })
      } else {
        toast({
          title: "Evidence Added",
          description: "You earned 2 🍍 pineapples for continuing to build!",
        })
      }

      setContent("")
      setImageFile(null)
      setImagePreview("")
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to save evidence. Please try again.",
        variant: "destructive",
      })

      posthog.captureException(error, {
        action: 'submit diary entry',
        route: 'lead-management',
        routeGroup: 'main',
        user,
        type: selectedType,
        content,
      })
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-secondary/20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold font-serif mb-3">Daily Diary</h1>
          <p className="text-lg text-muted-foreground">Capture your progress, insights, and building moments</p>
        </div>

        {hasCommittedToday && (
          <div className="mb-6 p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg">
            <p className="text-sm text-emerald-900 dark:text-emerald-100">
              ✨ You've already made your commit today! Keep building—additional evidence adds to your story.
            </p>
          </div>
        )}

        <Card className="shadow-lg border-2">
          <CardHeader>
            <CardTitle>Add Evidence</CardTitle>
            <CardDescription>
              Upload any piece of progress to maintain your streak and earn 🍍 pineapples
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-3">
                <Label>Evidence Type</Label>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {evidenceTypes.map(({ type, label, icon: Icon }) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setSelectedType(type)}
                      className={`flex flex-col items-center cursor-pointer gap-2 p-4 rounded-xl border-2 transition-all ${
                        selectedType === type
                          ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/50"
                          : "border-border hover:border-emerald-300 dark:hover:border-emerald-700"
                      }`}
                    >
                      <Icon
                        className={`h-6 w-6 ${selectedType === type ? "text-emerald-600" : "text-muted-foreground"}`}
                      />
                      <span
                        className={`text-xs font-medium ${selectedType === type ? "text-emerald-900 dark:text-emerald-100" : "text-muted-foreground"}`}
                      >
                        {label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {selectedType === "image" || selectedType === "screenshot" ? (
                <div className="space-y-3">
                  <Label htmlFor="image" className="">
                    Upload {selectedType === "screenshot" ? "Screenshot" : "Image"}
                  </Label>
                  <div className="flex items-center gap-4 cursor-pointer">
                    <Input
                      id="image"
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) {
                          setImageFile(file)
                          // Create preview URL
                          const reader = new FileReader()
                          reader.onload = () => setImagePreview(reader.result as string)
                          reader.readAsDataURL(file)
                        }
                      }}
                      className="flex-1 cursor-pointer"
                    />
                  </div>
                  {imagePreview && (
                    <img src={imagePreview} alt="Preview" className="max-w-sm rounded-lg border" />
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <Label htmlFor="content">{selectedType === "link" ? "URL" : "Content"}</Label>
                  <Textarea
                    id="content"
                    placeholder={
                      selectedType === "link"
                        ? "https://..."
                        : selectedType === "note"
                          ? "That brilliant idea you had in the shower..."
                          : "Describe your progress, what you learned, or what you built today..."
                    }
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    rows={6}
                    className="resize-none"
                  />
                </div>
              )}

              <Button
                type="submit"
                size="lg"
                className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white cursor-pointer"
                disabled={isUploading || (!content.trim() && !imageFile)}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="mr-2 h-5 w-5 cursor-pointer" />
                    Submit Evidence
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="mt-8 p-6 bg-muted/50 rounded-xl border border-border">
          <h3 className="font-semibold mb-2 flex items-center gap-2">
            <span>📧</span> Email Attachments
          </h3>
          <p className="text-sm text-muted-foreground">
            Forward screenshots, notes, or any evidence to{" "}
            <code className="px-2 py-1 bg-background rounded text-foreground font-mono text-xs">
              attachments@vamo.com
            </code>{" "}
            and they'll automatically appear in your library.
          </p>
        </div>
      </div>
    </div>
  )
}
