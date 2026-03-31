'use client'

import { useEffect, useRef, useState } from 'react'
import { createApplication, updateApplication } from '@/app/dashboard/actions'
import { uploadImage } from '@/utils/uploadImage'
import { Application, ApplicationImage } from '@/app/dashboard/types/application.types'
import Image from 'next/image'
import { X, Upload, Plus, Image as ImageIcon, Loader2, Trash2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { Badge } from '@/components/ui/badge'

const STATUSES = ['Applied', 'OA', 'Interview', 'Offer', 'Rejected', 'Ghosted']

type Props = {
  open: boolean
  onClose: () => void
  editing?: Application | null
}

export default function ApplicationModal({ open, onClose, editing }: Props) {
  const [companyName, setCompanyName] = useState('')
  const [jobTitle, setJobTitle] = useState('')
  const [description, setDescription] = useState('')
  const [status, setStatus] = useState('Applied')
  const [origin, setOrigin] = useState('')
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null)
  const [existingImages, setExistingImages] = useState<ApplicationImage[]>([])
  const [deletedImageIds, setDeletedImageIds] = useState<string[]>([])
  const [deletedImagePaths, setDeletedImagePaths] = useState<string[]>([])
  const [newFiles, setNewFiles] = useState<File[]>([])
  const [newPreviews, setNewPreviews] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const thumbRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return

    if (editing) {
      setCompanyName(editing.company_name)
      setJobTitle(editing.job_title)
      setDescription(editing.description ?? '')
      setStatus(editing.status)
      setOrigin(editing.origin ?? '')
      setThumbnailUrl(editing.thumbnail_url ?? null)
      setExistingImages(editing.application_images ?? [])
    } else {
      setCompanyName('')
      setJobTitle('')
      setDescription('')
      setStatus('Applied')
      setOrigin('')
      setThumbnailUrl(null)
      setExistingImages([])
    }

    setThumbnailFile(null)
    setThumbnailPreview(null)
    setDeletedImageIds([])
    setDeletedImagePaths([])
    setNewFiles([])
    setNewPreviews([])
    setError('')
  }, [open])

  function handleClose() {
    setNewFiles([])
    setNewPreviews([])
    setDeletedImageIds([])
    setDeletedImagePaths([])
    setThumbnailFile(null)
    setThumbnailPreview(null)
    setError('')
    onClose()
  }

  function handleThumbnailSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setThumbnailFile(file)
    setThumbnailPreview(URL.createObjectURL(file))
    e.target.value = ''
  }

  function removeThumbnail() {
    setThumbnailFile(null)
    setThumbnailPreview(null)
    setThumbnailUrl(null)
  }

  function handleNewImages(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? [])
    setNewFiles(prev => [...prev, ...files])
    setNewPreviews(prev => [...prev, ...files.map(f => URL.createObjectURL(f))])
    e.target.value = ''
  }

  function removeExistingImage(img: ApplicationImage) {
    setExistingImages(prev => prev.filter(i => i.id !== img.id))
    setDeletedImageIds(prev => [...prev, img.id])
    setDeletedImagePaths(prev => [...prev, img.path])
  }

  function removeNewImage(idx: number) {
    setNewFiles(prev => prev.filter((_, i) => i !== idx))
    setNewPreviews(prev => prev.filter((_, i) => i !== idx))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!companyName || !jobTitle) { setError('Company and job title are required.'); return }
    setError('')
    setLoading(true)

    try {
      let finalThumbnailUrl = thumbnailUrl
      if (thumbnailFile) {
        const { url } = await uploadImage(thumbnailFile)
        finalThumbnailUrl = url
      }

      // only upload brand new files, existingImages are never touched here
      const uploadedImages = await Promise.all(newFiles.map(f => uploadImage(f)))

      if (editing) {
        await updateApplication(editing.id, {
          company_name: companyName,
          job_title: jobTitle,
          description,
          status,
          origin,
          thumbnail_url: finalThumbnailUrl,
          newImageFiles: uploadedImages,
          deletedImageIds,
          deletedImagePaths,
        })
      } else {
        await createApplication({
          company_name: companyName,
          job_title: jobTitle,
          description,
          status,
          origin,
          thumbnail_url: finalThumbnailUrl,
          imageFiles: uploadedImages,
        })
      }
      handleClose()
    } catch (e: any) {
      setError(e.message)
    }
    setLoading(false)
  }

  const displayThumbnail = thumbnailPreview ?? thumbnailUrl

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-xl max-h-[95vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">
            {editing ? 'Update Application' : 'Create Application'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 pt-2">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="company">Company *</Label>
              <Input
                id="company"
                value={companyName}
                onChange={e => setCompanyName(e.target.value)}
                placeholder="Google"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="job">Job Title *</Label>
              <Input
                id="job"
                value={jobTitle}
                onChange={e => setJobTitle(e.target.value)}
                placeholder="Senior Engineer"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Notes</Label>
            <Textarea
              id="description"
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Key requirements or referral info..."
              className="resize-none"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Status</Label>
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="origin">Origin</Label>
              <Input
                id="origin"
                value={origin}
                onChange={e => setOrigin(e.target.value)}
                placeholder="LinkedIn, Direct, etc."
              />
            </div>
          </div>

          {/* Thumbnail */}
          <div className="space-y-3">
            <Label>Company Thumbnail</Label>
            <div className="flex items-center gap-4 p-4 border rounded-lg bg-muted/30">
              {displayThumbnail ? (
                <div className="relative w-16 h-16 rounded-md overflow-hidden border bg-background flex-shrink-0">
                  <Image src={displayThumbnail} alt="preview" fill className="object-cover" unoptimized={!!thumbnailPreview} />
                  <button
                    type="button"
                    onClick={removeThumbnail}
                    className="absolute top-1 right-1 bg-destructive text-destructive-foreground rounded-full p-0.5 hover:scale-110 transition-transform"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <div className="w-16 h-16 rounded-md border-2 border-dashed flex items-center justify-center text-muted-foreground bg-background flex-shrink-0">
                  <ImageIcon className="w-6 h-6" />
                </div>
              )}
              <div className="space-y-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => thumbRef.current?.click()}
                >
                  <Upload className="w-3.5 h-3.5 mr-2" />
                  {displayThumbnail ? 'Replace' : 'Upload Icon'}
                </Button>
                <p className="text-[10px] text-muted-foreground uppercase font-semibold">Recommended: Square PNG/JPG</p>
              </div>
              <input ref={thumbRef} type="file" accept="image/*" className="hidden" onChange={handleThumbnailSelect} />
            </div>
            {thumbnailPreview && (
              <p className="text-xs text-blue-500">Pending upload — will save on submit</p>
            )}
          </div>

          {/* Screenshots */}
          <div className="space-y-3">
            <Label>
              Screenshots
              {newPreviews.length > 0 && <Badge className="ml-2">+{newPreviews.length} new</Badge>}
            </Label>
            <div className="flex flex-wrap gap-3">
              {existingImages.map(img => (
                <div key={img.id} className="relative w-20 h-20 rounded-md overflow-hidden border group">
                  <Image src={img.url} alt="screenshot" fill className="object-cover" />
                  <button
                    type="button"
                    onClick={() => removeExistingImage(img)}
                    className="absolute inset-0 bg-destructive/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                  >
                    <Trash2 className="w-5 h-5 text-white" />
                  </button>
                </div>
              ))}
              {newPreviews.map((src, i) => (
                <div key={i} className="relative w-20 h-20 rounded-md overflow-hidden border-2 border-primary group">
                  <Image src={src} alt="new" fill className="object-cover" unoptimized />
                  <button
                    type="button"
                    onClick={() => removeNewImage(i)}
                    className="absolute inset-0 bg-destructive/60 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"
                  >
                    <Trash2 className="w-5 h-5 text-white" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-20 h-20 border-2 border-dashed rounded-md flex flex-col items-center justify-center text-muted-foreground hover:bg-muted/50 transition-colors"
              >
                <Plus className="w-6 h-6" />
                <span className="text-[10px] mt-1 font-medium">Add</span>
              </button>
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={handleNewImages} />
            </div>
          </div>

          {error && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded-md">
              {error}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="ghost" onClick={handleClose}>Cancel</Button>
            <Button type="submit" disabled={loading} className="min-w-[120px]">
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                editing ? 'Save Changes' : 'Create Application'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}