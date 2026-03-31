import Link from 'next/link'
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ArrowRight, Briefcase, Globe, Zap, Shield } from "lucide-react"

export default function LandingPage() {
  return (
    <main className="relative min-h-screen bg-background text-foreground flex flex-col selection:bg-primary/30 overflow-hidden">
      
      <div className="absolute inset-0 z-0">
        <img 
          src="https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2070&auto=format&fit=crop" 
          alt="Workspace"
          className="w-full h-full object-cover opacity-[0.15] grayscale brightness-[0.5]"
        />
        
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,transparent_0%,hsl(var(--background))_75%)]" />
        
        <svg className="absolute inset-0 w-full h-full opacity-[0.03] pointer-events-none mix-blend-overlay">
          <filter id="noise">
            <feTurbulence type="fractalNoise" baseFrequency="0.80" numOctaves="4" stitchTiles="stitch" />
          </filter>
          <rect width="100%" height="100%" filter="url(#noise)" />
        </svg>

        <div className="absolute inset-0 bg-[linear-gradient(to_right,hsl(var(--border))_1px,transparent_1px),linear-gradient(to_bottom,hsl(var(--border))_1px,transparent_1px)] bg-[size:45px_45px] opacity-[0.2]" />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen">
        
        <nav className="flex items-center justify-between px-8 py-6 border-b border-border/40 backdrop-blur-md bg-background/30">
          <div className="flex items-center gap-2">
            <div className="bg-primary p-1.5 rounded-lg shadow-lg shadow-primary/20">
              <Briefcase className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-sm font-bold tracking-tighter uppercase">
              JOBTRACK
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild className="text-muted-foreground hover:text-foreground">
              <Link href="/login">Login</Link>
            </Button>
            <Button size="sm" asChild className="rounded-full px-5 shadow-md">
              <Link href="/register">Get started</Link>
            </Button>
          </div>
        </nav>

        {/* Hero*/}
        <section className="flex-1 flex flex-col items-center justify-center text-center px-6 gap-8 pb-32">
          <Badge variant="outline" className="rounded-full py-1 px-4 border-border bg-background/50 backdrop-blur-xl text-[10px] uppercase tracking-[0.2em] text-muted-foreground shadow-sm">
            <Zap className="h-3 w-3 mr-2 text-primary" />
            Job hunt, track and organized
          </Badge>

          <h1 className="text-6xl sm:text-8xl font-bold tracking-tighter leading-[0.85] max-w-4xl text-foreground">
            Stop losing track <br />
            <span className="text-muted-foreground/30 italic">where you applied.</span>
          </h1>

          <p className="text-muted-foreground text-lg sm:text-xl max-w-md leading-relaxed font-light">
            Keep your search clean. Track status, dates, and screenshots of your 
            <span className="text-foreground font-medium"> job applications</span>.
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-4 mt-6">
            <Button size="lg" asChild className="rounded-full px-10 h-14 text-base font-semibold shadow-2xl shadow-primary/20 transition-all hover:-translate-y-0.5">
              <Link href="/register" className="flex items-center gap-2">
                Start tracking <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="outline" size="lg" asChild className="rounded-full px-10 h-14 border-border bg-background/50 backdrop-blur-sm">
              <Link href="/login">View Demo</Link>
            </Button>
          </div>

          {/* SVG Icons */}
          <div className="flex items-center gap-8 mt-12 text-muted-foreground/40">
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest">
              <Shield className="h-4 w-4" /> Secure Auth
            </div>
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest">
              <Globe className="h-4 w-4" /> Real-time Sync
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="px-8 py-12 flex flex-col md:flex-row items-center justify-between border-t border-border/50 text-[10px] uppercase tracking-[0.4em] text-muted-foreground/40 bg-background/80 backdrop-blur-md">
          <div className="flex items-center gap-2">
            <div className="h-1 w-1 rounded-full bg-primary animate-pulse" />
            Built for Web Developers
          </div>
          <div className="flex items-center gap-6 mt-4 md:mt-0">
            <span className="hover:text-foreground transition-colors cursor-pointer">Github</span>
            <span className="hover:text-foreground transition-colors cursor-pointer">Privacy</span>
            <span className="hover:text-foreground transition-colors cursor-pointer">Terms</span>
          </div>
        </footer>
      </div>
    </main>
  )
}