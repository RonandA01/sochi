import { useState } from 'react'
import { motion } from 'framer-motion'
import { Plus, Download } from 'lucide-react'
import * as XLSX from 'xlsx'
import Layout from '@/components/layout/Layout'
import Header from '@/components/layout/Header'
import ChildTable from '@/components/children/ChildTable'
import ChildForm from '@/components/children/ChildForm'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { useChildren, useDeleteChild, useRecalculateStatus } from '@/hooks/useChildren'
import { WEIGHT_STATUS_LABELS, HEIGHT_STATUS_LABELS, formatDate } from '@/lib/utils'
import { toast } from 'sonner'

export default function Children() {
  const { data = [], isLoading } = useChildren()
  const deleteMutation = useDeleteChild()
  const recalcMutation = useRecalculateStatus()

  const [formOpen, setFormOpen] = useState(false)
  const [editChild, setEditChild] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const handleEdit = (child) => {
    setEditChild(child)
    setFormOpen(true)
  }

  const handleCloseForm = () => {
    setFormOpen(false)
    setEditChild(null)
  }

  const handleDeleteConfirm = () => {
    if (!deleteTarget) return
    deleteMutation.mutate(deleteTarget.child_id, {
      onSuccess: () => setDeleteTarget(null),
      onError: () => setDeleteTarget(null),
    })
  }

  const handleExport = () => {
    if (!data.length) return toast.error('No data to export.')
    const rows = data.map(c => ({
      'Child Name': c.childs_name,
      "Mother's Name": c.mothers_name,
      Zone: c.zone,
      Sex: c.sex?.sex || '',
      Indigenous: c.indigenous?.indigenous || '',
      Birthdate: formatDate(c.birthdate),
      'Weighing Date': formatDate(c.actual_date),
      'Age (months)': c.age_in_months,
      'Weight (kg)': c.weight,
      'Height (cm)': c.height,
      'Weight Status': WEIGHT_STATUS_LABELS[c.weight_status] || c.weight_status || '',
      'Height Status': HEIGHT_STATUS_LABELS[c.height_status] || c.height_status || '',
    }))
    const ws = XLSX.utils.json_to_sheet(rows)
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Children')
    XLSX.writeFile(wb, `SOCHI_Children_${new Date().toISOString().slice(0, 10)}.xlsx`)
    toast.success('Exported successfully!')
  }

  return (
    <Layout>
      <Header
        title="Children Records"
        subtitle="Active children 0 – 59 months · Barangay Cadlan"
        actions={
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-4 w-4 mr-1" />
              Export
            </Button>
            <Button size="sm" onClick={() => setFormOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Add Child
            </Button>
          </div>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="p-6"
      >
        <ChildTable
          data={data}
          isLoading={isLoading}
          onEdit={handleEdit}
          onDelete={setDeleteTarget}
          onRecalculate={(child) => recalcMutation.mutate(child)}
        />
      </motion.div>

      <ChildForm
        open={formOpen}
        onClose={handleCloseForm}
        child={editChild}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete Child Record?"
        description={`This will permanently delete the record for "${deleteTarget?.childs_name}". This action cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </Layout>
  )
}
