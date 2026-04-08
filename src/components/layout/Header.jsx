import { Bell, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'

export default function Header({ title, subtitle, actions }) {
  const { profile } = useAuth()

  return (
    <header className="h-16 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 flex items-center justify-between px-6 sticky top-0 z-30">
      <div>
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {actions}
        <div className="text-right hidden sm:block">
          <p className="text-sm font-medium">{profile?.name || 'Health Worker'}</p>
          <p className="text-xs text-muted-foreground capitalize">{profile?.role || 'health worker'}</p>
        </div>
      </div>
    </header>
  )
}
