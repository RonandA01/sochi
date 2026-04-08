import { cn, getWeightStatusColor, getHeightStatusColor, WEIGHT_STATUS_LABELS, HEIGHT_STATUS_LABELS } from '@/lib/utils'

export function WeightStatusBadge({ status, className }) {
  if (!status) return <span className="text-muted-foreground text-xs">—</span>
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border',
      getWeightStatusColor(status),
      className
    )}>
      {WEIGHT_STATUS_LABELS[status] || status}
    </span>
  )
}

export function HeightStatusBadge({ status, className }) {
  if (!status) return <span className="text-muted-foreground text-xs">—</span>
  return (
    <span className={cn(
      'inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold border',
      getHeightStatusColor(status),
      className
    )}>
      {HEIGHT_STATUS_LABELS[status] || status}
    </span>
  )
}
