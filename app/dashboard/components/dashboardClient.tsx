"use client"

import { useState, useEffect } from 'react'
import { Application } from '../types/application.types'
import { deleteApplication } from '../actions'
import ApplicationModal from './applicationModal'
import Image from 'next/image'
import Link from 'next/link'

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { 
  Plus, 
  LogOut, 
  Eye, 
  Pencil, 
  Trash2, 
} from "lucide-react"

const STATUS_VARIANTS: Record<string, string> = {
  Applied:   'bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20',
  OA:         'bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20',
  Interview: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20',
  Offer:     'bg-primary text-primary-foreground hover:bg-primary/90',
  Rejected:  'bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20',
  Ghosted:   'bg-muted text-muted-foreground border-transparent hover:bg-muted/80',
}

export default function DashboardClient({ applications }: { applications: Application[] }) {
  const [mounted, setMounted] = useState(false) // Added mounted state
  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState<Application | null>(null)
  const [filter, setFilter] = useState('All')
  const [deleting, setDeleting] = useState<string | null>(null)

  // Fix hydration by waiting for mount
  useEffect(() => {
    setMounted(true)
  }, [])

  const statuses = ['All', 'Applied', 'OA', 'Interview', 'Offer', 'Rejected', 'Ghosted']
  const filtered = filter === 'All' ? applications : applications.filter(a => a.status === filter)

  function openAdd() { setEditing(null); setModalOpen(true) }
  function openEdit(app: Application) { setEditing(app); setModalOpen(true) }

  async function handleDelete(id: string) {
    if (!confirm('Delete this application?')) return
    setDeleting(id)
    await deleteApplication(id)
    setDeleting(null)
  }

  const stats = [
    { label: 'Total', count: applications.length },
    { label: 'Applied', count: applications.filter(a => a.status === 'Applied').length },
    { label: 'Interview', count: applications.filter(a => a.status === 'Interview').length },
    { label: 'Offer', count: applications.filter(a => a.status === 'Offer').length },
    { label: 'Rejected', count: applications.filter(a => a.status === 'Rejected').length },
    { label: 'Ghosted', count: applications.filter(a => a.status === 'Ghosted').length },
  ]

  // Prevent hydration mismatch by returning a consistent shell until mounted
  if (!mounted) {
    return <div className="min-h-screen bg-background" />
  }

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/10">
      <div className="max-w-6xl mx-auto px-6 py-10 space-y-8">

        {/* Header */}
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
            <p className="text-muted-foreground">Manage and track your job applications.</p>
          </div>
          <div className="flex items-center gap-2">
            <form action="/auth/logout" method="POST">
              <Button variant="outline" size="sm">
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </Button>
            </form>
            <Button onClick={openAdd} size="sm">
              <Plus className="mr-2 h-4 w-4" />
              New Application
            </Button>
          </div>
        </header>

        {/* Stats Section */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {stats.map((s) => (
            <Card key={s.label} className="border-border bg-card">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {s.label}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className="text-2xl font-bold">{s.count}</div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Content Area */}
        <div className="space-y-6">
          <Tabs defaultValue="All" value={filter} onValueChange={setFilter} className="w-full">
            <div className="flex items-center justify-between mb-4">
              <TabsList className="bg-muted/50 border">
                {statuses.map(s => (
                  <TabsTrigger key={s} value={s} className="px-4 py-1.5 text-xs">
                    {s}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>

            <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
              <Table>
                <TableHeader className="bg-muted/30">
                  <TableRow>
                    <TableHead className="py-4">Company</TableHead>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="hidden md:table-cell">Assets</TableHead>
                    <TableHead className="hidden lg:table-cell">Applied Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-48 text-center text-muted-foreground italic">
                        No records found matching your selection.
                      </TableCell>
                    </TableRow>
                  ) : (
                    filtered.map((app) => (
                      <TableRow key={app.id} className="hover:bg-muted/20 transition-colors">
                        <TableCell className="py-4">
                          <div className="font-semibold">{app.company_name}</div>
                          <div className="text-xs text-muted-foreground">{app.origin || 'Direct'}</div>
                        </TableCell>
                        <TableCell className="font-medium">{app.job_title}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={STATUS_VARIANTS[app.status]}>
                            {app.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          <div className="flex -space-x-2">
                            {app.thumbnail_url && (
                              <div className="relative w-8 h-8 rounded-full border-2 border-background overflow-hidden bg-muted">
                                <Image src={app.thumbnail_url} alt="Logo" fill className="object-cover" />
                              </div>
                            )}
                            {(app.application_images ?? []).slice(0, 2).map((img, i) => (
                              <div key={i} className="relative w-8 h-8 rounded-full border-2 border-background overflow-hidden bg-muted">
                                <Image src={img.url} alt="Shot" fill className="object-cover" />
                              </div>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell text-sm text-muted-foreground">
                          {/* Safe date rendering on client */}
                          {new Date(app.created_at).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                              <Link href={`/dashboard/application/${app.id}`}>
                                <Eye className="h-4 w-4" />
                              </Link>
                            </Button>
                            <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(app)}>
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                              onClick={() => handleDelete(app.id)}
                              disabled={deleting === app.id}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </Tabs>
        </div>
      </div>

      <ApplicationModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
      />
    </div>
  )
}