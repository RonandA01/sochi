import { motion } from 'framer-motion'
import { Baby, Archive, AlertTriangle, CheckCircle, TrendingUp, MapPin } from 'lucide-react'
import Layout from '@/components/layout/Layout'
import Header from '@/components/layout/Header'
import StatsCard from '@/components/dashboard/StatsCard'
import { WeightStatusChart, HeightStatusChart, ZoneBarChart } from '@/components/dashboard/StatusChart'
import { useChildStats } from '@/hooks/useChildren'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function Dashboard() {
  const { data: stats, isLoading } = useChildStats()

  const normalCount = stats?.weightCounts?.N ?? 0
  const abnormalCount = (stats?.total ?? 0) - normalCount
  const normalPct = stats?.total ? Math.round((normalCount / stats.total) * 100) : 0

  const topZone = stats?.zoneCounts
    ? Object.entries(stats.zoneCounts).sort((a, b) => b[1] - a[1])[0]
    : null

  return (
    <Layout>
      <Header
        title="Dashboard"
        subtitle="Nutritional status overview — Barangay Cadlan"
      />

      <div className="p-6 space-y-6">
        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatsCard
            title="Active Children"
            value={stats?.total}
            subtitle="0 – 59 months old"
            icon={Baby}
            color="blue"
            isLoading={isLoading}
            delay={0}
          />
          <StatsCard
            title="Normal Status"
            value={normalCount}
            subtitle={`${normalPct}% of active children`}
            icon={CheckCircle}
            color="green"
            isLoading={isLoading}
            delay={0.07}
          />
          <StatsCard
            title="Needs Attention"
            value={abnormalCount}
            subtitle="Underweight, overweight, or stunted"
            icon={AlertTriangle}
            color="amber"
            isLoading={isLoading}
            delay={0.14}
          />
          <StatsCard
            title="Archived"
            value={stats?.archived}
            subtitle="Children over 59 months"
            icon={Archive}
            color="slate"
            isLoading={isLoading}
            delay={0.21}
          />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <WeightStatusChart counts={stats?.weightCounts} isLoading={isLoading} />
          <HeightStatusChart counts={stats?.heightCounts} isLoading={isLoading} />
        </div>

        {/* Zone Bar + Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <ZoneBarChart counts={stats?.zoneCounts} isLoading={isLoading} />
          </div>

          {/* Status Summary Table */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-blue-500" />
                  Weight Status Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { key: 'N',   label: 'Normal',               color: 'bg-emerald-500', text: 'text-emerald-700' },
                  { key: 'UW',  label: 'Underweight',          color: 'bg-amber-500',   text: 'text-amber-700' },
                  { key: 'SUW', label: 'Severely Underweight', color: 'bg-red-500',     text: 'text-red-700' },
                  { key: 'OW',  label: 'Overweight',           color: 'bg-purple-500',  text: 'text-purple-700' },
                ].map(({ key, label, color, text }) => {
                  const count = stats?.weightCounts?.[key] ?? 0
                  const pct = stats?.total ? Math.round((count / stats.total) * 100) : 0
                  return (
                    <div key={key} className="space-y-1">
                      <div className="flex justify-between text-xs">
                        <span className={`font-medium ${text}`}>{label}</span>
                        <span className="text-muted-foreground">{count} ({pct}%)</span>
                      </div>
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pct}%` }}
                          transition={{ delay: 0.6, duration: 0.6, ease: 'easeOut' }}
                          className={`h-full rounded-full ${color}`}
                        />
                      </div>
                    </div>
                  )
                })}

                {topZone && (
                  <div className="pt-3 border-t mt-3">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      Highest concentration: <span className="font-semibold text-foreground ml-1">{topZone[0]}</span>
                      <span className="ml-auto text-foreground font-semibold">{topZone[1]}</span>
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </Layout>
  )
}
