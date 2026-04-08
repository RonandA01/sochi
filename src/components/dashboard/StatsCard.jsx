import { motion } from 'framer-motion'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export default function StatsCard({ title, value, subtitle, icon: Icon, color = 'blue', isLoading, delay = 0 }) {
  const colors = {
    blue:    { bg: 'bg-blue-50',    icon: 'text-blue-500',    border: 'border-blue-100' },
    green:   { bg: 'bg-emerald-50', icon: 'text-emerald-500', border: 'border-emerald-100' },
    red:     { bg: 'bg-red-50',     icon: 'text-red-500',     border: 'border-red-100' },
    amber:   { bg: 'bg-amber-50',   icon: 'text-amber-500',   border: 'border-amber-100' },
    purple:  { bg: 'bg-purple-50',  icon: 'text-purple-500',  border: 'border-purple-100' },
    slate:   { bg: 'bg-slate-50',   icon: 'text-slate-500',   border: 'border-slate-200' },
  }
  const c = colors[color] || colors.blue

  if (isLoading) {
    return (
      <Card className="border shadow-sm">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div className="space-y-2 flex-1">
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-8 w-16" />
              <Skeleton className="h-3 w-32" />
            </div>
            <Skeleton className="h-12 w-12 rounded-xl" />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.35, ease: 'easeOut' }}
    >
      <Card className={cn('border shadow-sm hover:shadow-md transition-shadow', c.border)}>
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {title}
              </p>
              <p className="text-3xl font-bold mt-1 text-foreground">{value ?? '—'}</p>
              {subtitle && (
                <p className="text-xs text-muted-foreground mt-1 truncate">{subtitle}</p>
              )}
            </div>
            <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ml-3', c.bg)}>
              <Icon className={cn('w-6 h-6', c.icon)} />
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  )
}
