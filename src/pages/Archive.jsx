import { motion } from 'framer-motion'
import { Archive as ArchiveIcon, Download } from 'lucide-react'
import * as XLSX from 'xlsx'
import Layout from '@/components/layout/Layout'
import Header from '@/components/layout/Header'
import ChildTable from '@/components/children/ChildTable'
import { Button } from '@/components/ui/button'
import { useArchivedChildren } from '@/hooks/useChildren'
import { WEIGHT_STATUS_LABELS, HEIGHT_STATUS_LABELS, formatDate } from '@/lib/utils'
import { Card, CardContent } from '@/components/ui/card'
import { toast } from 'sonner'

export default function Archive() {
  const { data = [], isLoading } = useArchivedChildren()

  const handleExport = () => {
    if (!data.length) return toast.error('No archived data to export.')
    const rows = data.map(c => ({
      'Child Name': c.childs_name,
      "Mother's Name": c.mothers_name,
      Zone: c.zone,
      Sex: c.sex?.sex || '',
      'Age (months)': c.age_in_months,
      'Weight (kg)': c.weight,
      'Height (cm)': c.height,
      'Weight Status': WEIGHT_STATUS_LABELS[c.weight_status] || c.weight_status || '',
      'Height Status': HEIGHT_STATUS_LABELS[c.height_status] || c.height_status || '',
      'Weighing Date': formatDate(c.actual_date),
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Archive')
    XLSX.writeFile(wb, `SOCHI_Archive_${new Date().toISOString().slice(0, 10)}.xlsx`)
    toast.success('Archive exported!')
  }

  return (
    <Layout>
      <Header
        title="Archive"
        subtitle="Children who have passed 59 months of age"
        actions={
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="p-6 space-y-4"
      >
        <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
          <ArchiveIcon className="w-4 h-4 flex-shrink-0" />
          <p>
            These records are <strong>read-only</strong>. Children are automatically moved here once they reach 60 months (5 years) of age.
            Archived records are retained for historical reference and NNC reporting.
          </p>
        </div>

        <ChildTable
          data={data}
          isLoading={isLoading}
          readOnly
        />
      </motion.div>
    </Layout>
  )
}
