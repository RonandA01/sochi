import { useState, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import * as XLSX from 'xlsx'
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, X, Download, Loader2 } from 'lucide-react'
import Layout from '@/components/layout/Layout'
import Header from '@/components/layout/Header'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { WeightStatusBadge, HeightStatusBadge } from '@/components/children/StatusBadge'
import { useUpsertChild } from '@/hooks/useChildren'
import { useAuthStore } from '@/store/authStore'
import { calcAgeInMonths } from '@/lib/utils'
import {
  calculateWeightStatus,
  calculateHeightStatus,
  calculateWeightForLengthStatus,
} from '@/lib/healthCalculations'
import { toast } from 'sonner'

// Expected Excel columns (case-insensitive match)
const COL_MAP = {
  zone: ['zone'],
  mothers_name: ['mothersname', "mother's name", 'mothers name', 'mother name'],
  childs_name: ['childsname', "child's name", 'childs name', 'child name'],
  sex: ['sex', 'gender'],
  indigenous: ['indigenous', 'ip'],
  birthdate: ['birthdate', 'date of birth', 'dob'],
  actual_date: ['actualdate', 'weighing date', 'date of weighing'],
  weight: ['weight', 'weight (kg)', 'wt'],
  height: ['height', 'height (cm)', 'ht'],
}

function normalizeHeader(h) {
  return String(h).toLowerCase().replace(/[^a-z0-9]/g, '')
}

function mapRow(row, headerMap) {
  const get = (field) => {
    const key = headerMap[field]
    return key !== undefined ? row[key] : undefined
  }

  const sexRaw = String(get('sex') || '').trim().toLowerCase()
  const sexCode = sexRaw.startsWith('m') ? 'M' : 'F'
  const sexId = sexCode === 'M' ? 1 : 2

  const indRaw = String(get('indigenous') || '').trim().toLowerCase()
  const indId = indRaw === 'yes' || indRaw === '1' ? 1 : 2

  // Parse dates from Excel (can be a number or string)
  const parseDate = (val) => {
    if (!val) return null
    if (typeof val === 'number') {
      // Excel serial date
      const d = XLSX.SSF.parse_date_code(val)
      return `${d.y}-${String(d.m).padStart(2, '0')}-${String(d.d).padStart(2, '0')}`
    }
    const str = String(val).trim()
    // Try common formats: MM/DD/YYYY, YYYY-MM-DD, etc.
    const parts = str.split(/[\/\-\.]/)
    if (parts.length === 3) {
      if (parts[0].length === 4) return `${parts[0]}-${parts[1].padStart(2,'0')}-${parts[2].padStart(2,'0')}`
      return `${parts[2]}-${parts[0].padStart(2,'0')}-${parts[1].padStart(2,'0')}`
    }
    return str
  }

  const birthdate = parseDate(get('birthdate'))
  const actual_date = parseDate(get('actual_date'))
  const weight = parseFloat(get('weight'))
  const height = parseFloat(get('height'))
  const age_in_months = actual_date && birthdate ? calcAgeInMonths(birthdate, actual_date) : null

  const weight_status = calculateWeightStatus(weight, age_in_months, sexCode)
  const height_status = calculateHeightStatus(height, age_in_months, sexCode)
  const weight_for_length_status = calculateWeightForLengthStatus(weight, height, age_in_months, sexCode)
  const is_archived = age_in_months !== null && age_in_months > 59

  return {
    zone: String(get('zone') || '').trim(),
    mothers_name: String(get('mothers_name') || '').trim(),
    childs_name: String(get('childs_name') || '').trim(),
    sex_id: sexId,
    ind_id: indId,
    birthdate,
    actual_date,
    weight: isNaN(weight) ? null : weight,
    height: isNaN(height) ? null : height,
    age_in_months,
    weight_status,
    height_status,
    weight_for_length_status,
    is_archived,
    sexCode,
  }
}

function buildHeaderMap(headers) {
  const map = {}
  headers.forEach((h, idx) => {
    const norm = normalizeHeader(h)
    for (const [field, aliases] of Object.entries(COL_MAP)) {
      if (aliases.includes(norm) && !(field in map)) {
        map[field] = idx
      }
    }
  })
  return map
}

export default function Import() {
  const fileRef = useRef(null)
  const [preview, setPreview] = useState(null) // { rows: [], errors: [] }
  const [importing, setImporting] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const upsertChild = useUpsertChild()
  const user = useAuthStore(s => s.user)

  const processFile = (file) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const wb = XLSX.read(e.target.result, { type: 'array' })
        const ws = wb.Sheets[wb.SheetNames[0]]
        const raw = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' })
        if (raw.length < 2) return toast.error('Spreadsheet appears to be empty.')

        const headers = raw[0].map(String)
        const headerMap = buildHeaderMap(headers)

        const rows = []
        const errors = []

        raw.slice(1).forEach((rawRow, i) => {
          if (rawRow.every(c => !c)) return // skip blank rows
          const obj = {}
          headers.forEach((h, idx) => { obj[idx] = rawRow[idx] })
          const mapped = mapRow(obj, headerMap)

          const rowErrors = []
          if (!mapped.childs_name) rowErrors.push("Missing child's name")
          if (!mapped.birthdate) rowErrors.push('Missing or invalid birthdate')
          if (!mapped.actual_date) rowErrors.push('Missing or invalid weighing date')
          if (!mapped.weight) rowErrors.push('Missing or invalid weight')
          if (!mapped.height) rowErrors.push('Missing or invalid height')

          rows.push({ ...mapped, _index: i + 2, _errors: rowErrors })
          if (rowErrors.length) errors.push({ row: i + 2, errors: rowErrors })
        })

        setPreview({ rows, errors, fileName: file.name })
      } catch (err) {
        toast.error('Failed to read file: ' + err.message)
      }
    }
    reader.readAsArrayBuffer(file)
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) processFile(file)
  }

  const handleFileChange = (e) => {
    processFile(e.target.files[0])
    e.target.value = ''
  }

  const handleImport = async () => {
    if (!preview?.rows) return
    const validRows = preview.rows.filter(r => r._errors.length === 0)
    if (!validRows.length) return toast.error('No valid rows to import.')

    setImporting(true)
    let success = 0, failed = 0

    for (const row of validRows) {
      const { _index, _errors, sexCode, ...data } = row
      try {
        await new Promise((resolve, reject) =>
          upsertChild.mutate(
            { childData: { ...data, user_id: user?.id, sexCode }, childId: undefined },
            { onSuccess: resolve, onError: reject }
          )
        )
        success++
      } catch {
        failed++
      }
    }

    setImporting(false)
    setPreview(null)
    toast.success(`Import complete: ${success} added${failed ? `, ${failed} failed` : ''}.`)
  }

  const downloadTemplate = () => {
    const headers = ['zone', 'mothers_name', 'childs_name', 'sex', 'indigenous', 'birthdate', 'actual_date', 'weight', 'height']
    const example = ['Zone 1', 'Maria Santos', 'Juan Santos Jr.', 'M', 'NO', '2022-01-15', '2024-04-08', '12.5', '85.0']
    const ws = XLSX.utils.aoa_to_sheet([headers, example])
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, ws, 'Children Import')
    XLSX.writeFile(wb, 'SOCHI_Import_Template.xlsx')
  }

  const validCount = preview?.rows.filter(r => r._errors.length === 0).length ?? 0
  const errorCount = preview?.errors.length ?? 0

  return (
    <Layout>
      <Header
        title="Import Data"
        subtitle="Bulk import child records from Excel"
        actions={
          <Button variant="outline" size="sm" onClick={downloadTemplate}>
            <Download className="h-4 w-4 mr-1" />
            Template
          </Button>
        }
      />

      <div className="p-6 space-y-6 max-w-4xl">
        {/* Upload zone */}
        <AnimatePresence mode="wait">
          {!preview ? (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Upload Excel File</CardTitle>
                  <CardDescription>
                    Accepts .xlsx or .xls files. Download the template to see the expected column format.
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div
                    className={`border-2 border-dashed rounded-xl p-12 text-center transition-all cursor-pointer ${
                      dragOver
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true) }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={handleDrop}
                    onClick={() => fileRef.current?.click()}
                  >
                    <FileSpreadsheet className={`w-12 h-12 mx-auto mb-3 ${dragOver ? 'text-blue-500' : 'text-slate-400'}`} />
                    <p className="font-medium text-slate-700">Drop your Excel file here</p>
                    <p className="text-sm text-muted-foreground mt-1">or click to browse</p>
                    <p className="text-xs text-muted-foreground mt-3">.xlsx · .xls · max 5MB</p>
                    <input
                      ref={fileRef}
                      type="file"
                      accept=".xlsx,.xls"
                      className="hidden"
                      onChange={handleFileChange}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Instructions */}
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Required Columns</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    {[
                      { col: 'zone', desc: 'Zone 1–7' },
                      { col: 'mothers_name', desc: "Mother's full name" },
                      { col: 'childs_name', desc: "Child's full name" },
                      { col: 'sex', desc: 'M or F' },
                      { col: 'indigenous', desc: 'YES or NO' },
                      { col: 'birthdate', desc: 'YYYY-MM-DD' },
                      { col: 'actual_date', desc: 'Weighing date' },
                      { col: 'weight', desc: 'Weight in kg' },
                      { col: 'height', desc: 'Height in cm' },
                    ].map(({ col, desc }) => (
                      <div key={col} className="bg-slate-50 rounded-md px-3 py-2 border border-slate-100">
                        <code className="text-blue-600 font-mono font-semibold">{col}</code>
                        <p className="text-muted-foreground mt-0.5">{desc}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="preview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {/* Summary bar */}
              <div className="flex items-center justify-between p-4 bg-white border rounded-xl shadow-sm">
                <div className="flex items-center gap-4">
                  <FileSpreadsheet className="w-5 h-5 text-emerald-500" />
                  <div>
                    <p className="font-medium text-sm">{preview.fileName}</p>
                    <p className="text-xs text-muted-foreground">{preview.rows.length} rows found</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1 text-sm text-emerald-600 font-medium">
                    <CheckCircle2 className="w-4 h-4" /> {validCount} valid
                  </span>
                  {errorCount > 0 && (
                    <span className="flex items-center gap-1 text-sm text-red-500 font-medium">
                      <AlertCircle className="w-4 h-4" /> {errorCount} errors
                    </span>
                  )}
                  <Button variant="ghost" size="sm" onClick={() => setPreview(null)}>
                    <X className="h-4 w-4 mr-1" /> Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleImport}
                    disabled={importing || validCount === 0}
                  >
                    {importing
                      ? <><Loader2 className="h-4 w-4 mr-1 animate-spin" />Importing...</>
                      : <><Upload className="h-4 w-4 mr-1" />Import {validCount} Records</>
                    }
                  </Button>
                </div>
              </div>

              {/* Error summary */}
              {errorCount > 0 && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 space-y-2">
                  <p className="text-sm font-semibold text-red-700 flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" /> {errorCount} rows have errors and will be skipped:
                  </p>
                  {preview.errors.slice(0, 5).map(({ row, errors }) => (
                    <p key={row} className="text-xs text-red-600">
                      Row {row}: {errors.join(' · ')}
                    </p>
                  ))}
                  {errorCount > 5 && (
                    <p className="text-xs text-red-500">...and {errorCount - 5} more</p>
                  )}
                </div>
              )}

              {/* Preview table */}
              <div className="rounded-xl border bg-white shadow-sm overflow-hidden">
                <div className="overflow-x-auto max-h-96">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b sticky top-0">
                      <tr>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600">#</th>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600">Child</th>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600">Zone</th>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600">Sex</th>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600">Age (m)</th>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600">Weight</th>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600">Height</th>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600">Wt Status</th>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600">Ht Status</th>
                        <th className="px-3 py-2 text-left font-semibold text-slate-600">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.rows.map((row) => (
                        <tr
                          key={row._index}
                          className={`border-b ${row._errors.length ? 'bg-red-50' : 'hover:bg-slate-50'}`}
                        >
                          <td className="px-3 py-2 text-muted-foreground">{row._index}</td>
                          <td className="px-3 py-2 font-medium">{row.childs_name || '—'}</td>
                          <td className="px-3 py-2">{row.zone || '—'}</td>
                          <td className="px-3 py-2">{row.sexCode}</td>
                          <td className="px-3 py-2">{row.age_in_months ?? '—'}</td>
                          <td className="px-3 py-2">{row.weight ?? '—'}</td>
                          <td className="px-3 py-2">{row.height ?? '—'}</td>
                          <td className="px-3 py-2"><WeightStatusBadge status={row.weight_status} /></td>
                          <td className="px-3 py-2"><HeightStatusBadge status={row.height_status} /></td>
                          <td className="px-3 py-2">
                            {row._errors.length ? (
                              <span className="text-red-500 flex items-center gap-1">
                                <AlertCircle className="w-3 h-3" /> Error
                              </span>
                            ) : (
                              <span className="text-emerald-600 flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3" /> OK
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Layout>
  )
}
