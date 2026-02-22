'use client'

import { useSession, signOut } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import useSWR from 'swr'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { 
  Sparkles, 
  Settings, 
  ChevronRight,
  DollarSign,
  MapPin,
  Calendar,
  Shield,
  LogOut,
  Edit,
  Heart,
  Bookmark,
  Eye,
  Moon,
  Music,
  Dog,
  Palette
} from 'lucide-react'
import Link from 'next/link'

const fetcher = (url: string) => fetch(url).then((res) => res.json()).catch(() => null)

// Profile tag component
function ProfileTag({ children, variant = 'default' }: { children: React.ReactNode; variant?: 'pink' | 'green' | 'amber' | 'purple' | 'coral' | 'default' }) {
  const variants = {
    pink: 'bg-pink-500/20 text-pink-400 border-pink-500/30',
    green: 'bg-lime-500/20 text-lime-400 border-lime-500/30',
    amber: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    purple: 'bg-purple-500/20 text-purple-400 border-purple-500/30',
    coral: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    default: 'bg-muted text-muted-foreground border-border',
  }

  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium border ${variants[variant]}`}>
      {children}
    </span>
  )
}

// Preference row component
function PreferenceRow({ 
  icon: Icon, 
  iconBg,
  label, 
  value, 
  href 
}: { 
  icon: React.ComponentType<{ className?: string }>
  iconBg: string
  label: string
  value: string
  href?: string 
}) {
  const content = (
    <div className="flex items-center gap-4 p-4 hover:bg-muted/30 transition-colors rounded-xl">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${iconBg}`}>
        <Icon className="w-6 h-6" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-foreground">{label}</p>
        <p className="text-sm text-muted-foreground truncate">{value}</p>
      </div>
      <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
    </div>
  )

  if (href) {
    return <Link href={href}>{content}</Link>
  }
  return <div className="cursor-pointer">{content}</div>
}

// Stat item component
function StatItem({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="text-center">
      <p className="text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  )
}

export default function ProfilePage() {
  const { data: session } = useSession()
  const router = useRouter()
  
  // Fetch user data
  const { data: user, isLoading } = useSWR(
    session ? '/api/v1/users/me' : null,
    fetcher
  )

  // Fetch user profile for matching preferences
  const { data: userProfile } = useSWR(
    session ? '/api/v1/matching/profile' : null,
    fetcher
  )

  const handleSignOut = async () => {
    await signOut({ callbackUrl: '/' })
  }

  // Sample stats (in production, these would come from the API)
  const stats = {
    matches: 12,
    saved: 8,
    tours: 3,
  }

  // Sample tags (in production, these would come from userProfile)
  const userTags = [
    { label: 'Creative', icon: Palette, variant: 'coral' as const },
    { label: 'Night Owl', icon: Moon, variant: 'green' as const },
    { label: 'Music Head', icon: Music, variant: 'amber' as const },
    { label: 'Dog Mom', icon: Dog, variant: 'pink' as const },
  ]

  // Sample preferences
  const preferences = {
    budget: { min: 1500, max: 2000 },
    neighborhoods: ['Williamsburg', 'Bushwick', 'LES'],
    moveIn: 'Feb 1 - flexible',
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50 safe-area-inset-top">
          <div className="px-4 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-6 h-6 text-primary" />
                <h1 className="text-xl font-bold text-foreground">Profile</h1>
              </div>
            </div>
          </div>
        </header>
        <div className="p-4 animate-pulse">
          <Card className="border-border/50">
            <CardContent className="p-6">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-muted" />
                <div>
                  <div className="h-6 bg-muted rounded w-32 mb-2" />
                  <div className="h-4 bg-muted rounded w-48" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  const displayName = user?.name || session?.user?.name || 'User'
  const displayAge = user?.birthdate 
    ? Math.floor((new Date().getTime() - new Date(user.birthdate).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
    : null
  const isVerified = user?.verificationStatus === 'VERIFIED'

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-xl border-b border-border/50 safe-area-inset-top">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-6 h-6 text-primary" />
              <h1 className="text-xl font-bold text-foreground">Profile</h1>
            </div>
            <Link href="/dashboard/settings">
              <Button variant="ghost" size="icon" className="rounded-full">
                <Settings className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="px-4 py-4 pb-24 space-y-4">
        {/* Profile card */}
        <Card className="border-border/50 bg-card overflow-hidden">
          <CardContent className="p-6">
            {/* Avatar and basic info */}
            <div className="flex items-start gap-4 mb-6">
              <div className="relative">
                <Avatar className="w-20 h-20 border-2 border-primary/50">
                  <AvatarImage src={user?.avatarUrl || undefined} alt={displayName} />
                  <AvatarFallback className="bg-gradient-to-br from-purple-500 to-pink-500 text-white text-2xl">
                    {displayName.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <Link href="/dashboard/profile">
                  <button className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                    <Edit className="w-4 h-4 text-white" />
                  </button>
                </Link>
              </div>
              
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-xl font-bold text-foreground">
                    {displayName}{displayAge ? `, ${displayAge}` : ''}
                  </h2>
                  {isVerified && (
                    <span className="bg-secondary text-secondary-foreground px-2 py-0.5 rounded-full text-xs font-semibold flex items-center gap-1">
                      <Shield className="w-3 h-3" />
                      Verified
                    </span>
                  )}
                </div>
                <p className="text-sm text-muted-foreground line-clamp-2">
                  {user?.bio || 'Creative director looking for my NYC soulmate (apartment edition)'}
                </p>
              </div>
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2 mb-6">
              {userTags.map((tag, idx) => {
                const Icon = tag.icon
                return (
                  <ProfileTag key={idx} variant={tag.variant}>
                    <Icon className="w-3.5 h-3.5" />
                    {tag.label}
                  </ProfileTag>
                )
              })}
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-border/50">
              <StatItem value={stats.matches} label="Matches" />
              <div className="border-l border-border/50">
                <StatItem value={stats.saved} label="Saved" />
              </div>
              <div className="border-l border-border/50">
                <StatItem value={stats.tours} label="Tours" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Preferences section */}
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 px-1">
            Preferences
          </h3>
          <Card className="border-border/50 bg-card overflow-hidden">
            <CardContent className="p-0 divide-y divide-border/50">
              <PreferenceRow
                icon={DollarSign}
                iconBg="bg-amber-500/20 text-amber-400"
                label="Budget"
                value={`$${preferences.budget.min.toLocaleString()} - $${preferences.budget.max.toLocaleString()}/mo`}
                href="/dashboard/profile"
              />
              <PreferenceRow
                icon={MapPin}
                iconBg="bg-green-500/20 text-green-400"
                label="Neighborhoods"
                value={preferences.neighborhoods.join(', ')}
                href="/dashboard/profile"
              />
              <PreferenceRow
                icon={Calendar}
                iconBg="bg-pink-500/20 text-pink-400"
                label="Move-in"
                value={preferences.moveIn}
                href="/dashboard/profile"
              />
            </CardContent>
          </Card>
        </div>

        {/* Quick actions */}
        <div>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 px-1">
            Quick Actions
          </h3>
          <Card className="border-border/50 bg-card overflow-hidden">
            <CardContent className="p-0 divide-y divide-border/50">
              <PreferenceRow
                icon={Heart}
                iconBg="bg-pink-500/20 text-pink-400"
                label="My Matches"
                value="View your roommate matches"
                href="/app/match"
              />
              <PreferenceRow
                icon={Bookmark}
                iconBg="bg-purple-500/20 text-purple-400"
                label="Saved Rooms"
                value="Rooms you've bookmarked"
                href="/dashboard"
              />
              <PreferenceRow
                icon={Eye}
                iconBg="bg-blue-500/20 text-blue-400"
                label="Who Viewed Me"
                value="See who's interested"
                href="/dashboard"
              />
            </CardContent>
          </Card>
        </div>

        {/* Verification CTA (if not verified) */}
        {!isVerified && (
          <Card className="border-primary/30 bg-primary/5 overflow-hidden">
            <CardContent className="p-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-foreground">Get Verified</p>
                  <p className="text-sm text-muted-foreground">Boost your profile visibility</p>
                </div>
                <Link href="/dashboard/verify">
                  <Button size="sm" className="gradient-pink">
                    Verify
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Sign out button */}
        <Button 
          variant="outline" 
          className="w-full border-destructive/30 text-destructive hover:bg-destructive/10"
          onClick={handleSignOut}
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </main>
    </div>
  )
}








