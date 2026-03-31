import { createClient } from '@/utils/supabase/server'
import { redirect, notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronLeft, ExternalLink, Calendar, Paperclip } from 'lucide-react'
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

const STATUS_VARIANTS: Record<string, string> = {
  Applied:   'bg-blue-500/10 text-blue-500 border-blue-500/20 hover:bg-blue-500/20',
  OA:        'bg-amber-500/10 text-amber-500 border-amber-500/20 hover:bg-amber-500/20',
  Interview: 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20',
  Offer:     'bg-primary text-primary-foreground hover:bg-primary/90',
  Rejected:  'bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/20',
  Ghosted:   'bg-muted text-muted-foreground border-transparent hover:bg-muted/80',
}

export default async function ApplicationViewPage({ params }: { params: { id: string } }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: app, error } = await supabase
    .from('applications')
    .select('*, application_images(*)')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error || !app) notFound()

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-6 py-10">
        
        {/* Back Button */}
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-6 text-muted-foreground hover:text-foreground">
          <Link href="/dashboard">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to dashboard
          </Link>
        </Button>

        <div className="space-y-6">
          {/* Main Header Card */}
          <Card className="border-border bg-card shadow-sm">
            <CardContent className="p-8">
              <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                <div className="flex items-start gap-5">
                  {app.thumbnail_url ? (
                    <div className="relative w-20 h-20 rounded-xl overflow-hidden border bg-muted shadow-sm">
                      <Image src={app.thumbnail_url} alt="Logo" fill className="object-cover" />
                    </div>
                  ) : (
                    <div className="w-20 h-20 rounded-xl border-2 border-dashed flex items-center justify-center text-muted-foreground bg-muted/30">
                      <Paperclip className="w-8 h-8 opacity-20" />
                    </div>
                  )}
                  <div className="space-y-1">
                    <h1 className="text-3xl font-bold tracking-tight">{app.job_title}</h1>
                    <p className="text-xl text-muted-foreground font-medium">{app.company_name}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <Badge variant="outline" className={STATUS_VARIANTS[app.status]}>
                        {app.status}
                      </Badge>
                      {app.origin && (
                        <Badge variant="secondary" className="font-normal opacity-80">
                          {app.origin}
                        </Badge>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full">
                  <Calendar className="w-3.5 h-3.5" />
                  {new Date(app.created_at).toLocaleDateString('en-PH', { 
                    month: 'long', 
                    day: 'numeric', 
                    year: 'numeric' 
                  })}
                </div>
              </div>

              {app.description && (
                <div className="mt-8 space-y-3">
                  <Separator />
                  <div className="pt-4">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-3">
                      Notes & Description
                    </h3>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground/90">
                      {app.description}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Screenshots Grid */}
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="px-8 pt-8 pb-4">
              <CardTitle className="text-lg font-semibold flex items-center gap-2">
                Screenshots
                <Badge variant="secondary" className="ml-2 h-5 px-1.5 font-mono text-[10px]">
                  {app.application_images?.length ?? 0}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="px-8 pb-8">
              {app.application_images?.length === 0 ? (
                <div className="py-12 border-2 border-dashed rounded-xl flex flex-col items-center justify-center text-muted-foreground">
                  <p className="text-sm">No screenshots provided for this application.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {app.application_images?.map((img: { id: string; url: string }) => (
                    <a 
                      key={img.id} 
                      href={img.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="group relative aspect-video rounded-lg overflow-hidden border bg-muted hover:ring-2 hover:ring-primary/50 transition-all shadow-sm"
                    >
                      <Image 
                        src={img.url} 
                        alt="screenshot" 
                        fill 
                        className="object-cover transition-transform duration-500 group-hover:scale-110" 
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                        <span className="text-white text-[10px] font-medium flex items-center gap-1.5">
                          <ExternalLink className="w-3 h-3" />
                          View Full Size
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}