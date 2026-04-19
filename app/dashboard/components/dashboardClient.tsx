'use client'

import { useState, useEffect, useCallback, useTransition } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import { Application } from '../types/application.types'
import { StatCounts, ApplicationsParams } from '../actions'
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
} from '@/components/ui/table'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Plus,
  LogOut,
  Eye,
  Pencil,
  Trash2,
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CalendarDays,
  X,
  Loader2,
} from 'lucide-react'

const STATUS_VARIANTS: Record<string, string> = {
  Applied:   'bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20',
  OA:        'bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20',
  Interview: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20',
  Offer:     'bg-primary text-primary-foreground hover:bg-primary/90',
  Rejected:  'bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20',
  Ghosted:   'bg-muted text-muted-foreground border-transparent hover:bg-muted/80',
}

const PAGE_SIZE_OPTIONS = [10, 25, 50]
const STATUSES = ['All', 'Applied', 'OA', 'Interview', 'Offer', 'Rejected', 'Ghosted']

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

type Props = {
  applications: Application[]
  total: number
  stats: StatCounts
  params: Required<ApplicationsParams>
}

export default function DashboardClient({ applications, total, stats, params }: Props) {
  const router   = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()

  // Local UI state — mirrors current params, used for controlled inputs
  const [searchInput, setSearchInput] = useState(params.search)
  const [dateFrom, setDateFrom]       = useState(params.dateFrom)
  const [dateTo, setDateTo]           = useState(params.dateTo)

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing]     = useState<Application | null>(null)
  const [deleting, setDeleting]   = useState<string | null>(null)

  const debouncedSearch = useDebounce(searchInput, 400)

  // Push a new URL with merged params — resets page to 1 on filter changes
  const pushParams = useCallback((updates: Partial<ApplicationsParams>, resetPage = true) => {
    const next = new URLSearchParams({
      search:   params.search,
      status:   params.status,
      dateFrom: params.dateFrom,
      dateTo:   params.dateTo,
      page:     resetPage ? '1' : String(params.page),
      pageSize: String(params.pageSize),
    })
    Object.entries(updates).forEach(([k, v]) => {
      if (v === '' || v === undefined) next.delete(k)
      else next.set(k, String(v))
    })
    startTransition(() => router.push(`${pathname}?${next.toString()}`))
  }, [params, pathname, router])

  // Debounced search → push URL
  useEffect(() => {
    if (debouncedSearch === params.search) return
    pushParams({ search: debouncedSearch })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch])

  function handleStatusChange(status: string) {
    pushParams({ status })
  }

  function handleDateFromChange(value: string) {
    setDateFrom(value)
    const newTo = dateTo && value > dateTo ? '' : dateTo
    setDateTo(newTo)
    pushParams({ dateFrom: value, dateTo: newTo })
  }

  function handleDateToChange(value: string) {
    setDateTo(value)
    pushParams({ dateTo: value })
  }

  function clearDateFilter() {
    setDateFrom('')
    setDateTo('')
    pushParams({ dateFrom: '', dateTo: '' })
  }

  function handlePageChange(newPage: number) {
    pushParams({ page: newPage }, false)
  }

  function handlePageSizeChange(val: string) {
    pushParams({ pageSize: Number(val) }, true)
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this application?')) return
    setDeleting(id)
    await deleteApplication(id)
    setDeleting(null)
  }

  function openAdd()  { setEditing(null); setModalOpen(true) }
  function openEdit(app: Application) { setEditing(app); setModalOpen(true) }

  const totalPages = Math.max(1, Math.ceil(total / params.pageSize))
  const safePage   = Math.min(params.page, totalPages)
  const hasDateFilter = dateFrom !== ''

  const statCards = [
    { label: 'Total',     count: stats.total },
    //{ label: 'Today',     count: stats.today },
    { label: 'Applied',   count: stats.applied },
    { label: 'Interview', count: stats.interview },
    { label: 'Offer',     count: stats.offer },
    { label: 'Rejected',  count: stats.rejected },
    { label: 'Ghosted',   count: stats.ghosted },
  ]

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

        {/* Stat cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
          {statCards.map((s) => (
            <Card
              key={s.label}
              className={`border-border bg-card ${s.label === 'Today' ? 'border-primary/40 bg-primary/5' : ''}`}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-2">
                <CardTitle className={`text-xs font-medium uppercase tracking-wider ${s.label === 'Today' ? 'text-primary' : 'text-muted-foreground'}`}>
                  {s.label}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4 pt-0">
                <div className={`text-2xl font-bold ${s.label === 'Today' ? 'text-primary' : ''}`}>
                  {s.count}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main content */}
        <div className="space-y-4">
          <Tabs value={params.status} onValueChange={handleStatusChange} className="w-full">

            <div className="flex flex-col gap-3 mb-4">
              {/* Row 1: tabs + search */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="overflow-x-auto scrollbar-none">
                  <TabsList className="bg-muted/50 border w-max">
                    {STATUSES.map(s => (
                      <TabsTrigger key={s} value={s} className="px-4 py-1.5 text-xs">
                        {s}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                  <Input
                    placeholder="Search company, title…"
                    value={searchInput}
                    onChange={e => setSearchInput(e.target.value)}
                    className="pl-8 h-8 text-sm"
                  />
                  {isPending && (
                    <Loader2 className="absolute right-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground animate-spin" />
                  )}
                </div>
              </div>

              {/* Row 2: date filter */}
              <div className="flex flex-wrap items-center gap-2">
                <CalendarDays className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <span className="text-xs text-muted-foreground shrink-0">Date:</span>

                <Input
                  type="date"
                  value={dateFrom}
                  onChange={e => handleDateFromChange(e.target.value)}
                  className="h-8 w-36 text-xs"
                />

                <span className="text-xs text-muted-foreground">to</span>

                <Input
                  type="date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={e => handleDateToChange(e.target.value)}
                  disabled={!dateFrom}
                  className="h-8 w-36 text-xs disabled:opacity-40 disabled:cursor-not-allowed"
                />

                {hasDateFilter && (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearDateFilter}
                      className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                    >
                      <X className="h-3.5 w-3.5 mr-1" />
                      Clear
                    </Button>
                    <span className="text-xs text-muted-foreground italic">
                      {dateTo ? `${dateFrom} → ${dateTo}` : `${dateFrom} only`}
                    </span>
                  </>
                )}
              </div>
            </div>

            {/* Table */}
            <div className={`rounded-xl border border-border bg-card shadow-sm overflow-hidden transition-opacity duration-150 ${isPending ? 'opacity-60' : 'opacity-100'}`}>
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
                  {applications.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-48 text-center text-muted-foreground italic">
                        No records found matching your selection.
                      </TableCell>
                    </TableRow>
                  ) : (
                    applications.map((app) => (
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

            {/* Pagination footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>Rows per page</span>
                <Select value={String(params.pageSize)} onValueChange={handlePageSizeChange}>
                  <SelectTrigger className="h-7 w-16 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PAGE_SIZE_OPTIONS.map(n => (
                      <SelectItem key={n} value={String(n)} className="text-xs">{n}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <span className="mr-2">
                  {total === 0
                    ? '0 results'
                    : `${(safePage - 1) * params.pageSize + 1}–${Math.min(safePage * params.pageSize, total)} of ${total}`
                  }
                </span>
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handlePageChange(1)} disabled={safePage === 1 || isPending}>
                  <ChevronsLeft className="h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handlePageChange(safePage - 1)} disabled={safePage === 1 || isPending}>
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <span className="px-2 text-xs">{safePage} / {totalPages}</span>
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handlePageChange(safePage + 1)} disabled={safePage === totalPages || isPending}>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handlePageChange(totalPages)} disabled={safePage === totalPages || isPending}>
                  <ChevronsRight className="h-3.5 w-3.5" />
                </Button>
              </div>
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