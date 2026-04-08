import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  ChevronUp, ChevronDown, ChevronsUpDown, ChevronLeft, ChevronRight,
  Pencil, Trash2, RefreshCw, Info,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { WeightStatusBadge, HeightStatusBadge } from './StatusBadge'
import { formatDate } from '@/lib/utils'
import {
  Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/ui/tooltip'
import { getDietRecommendation } from '@/lib/healthCalculations'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'

export default function ChildTable({
  data = [],
  isLoading,
  onEdit,
  onDelete,
  onRecalculate,
  readOnly = false,
}) {
  const [globalFilter, setGlobalFilter] = useState('')
  const [sorting, setSorting] = useState([])
  const [dietChild, setDietChild] = useState(null)

  const columns = useMemo(() => [
    {
      accessorKey: 'childs_name',
      header: "Child's Name",
      cell: ({ row }) => (
        <div>
          <p className="font-medium text-sm">{row.original.childs_name}</p>
          <p className="text-xs text-muted-foreground">{row.original.mothers_name}</p>
        </div>
      ),
    },
    {
      accessorKey: 'zone',
      header: 'Zone',
      cell: ({ getValue }) => (
        <span className="text-sm bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-medium">
          {getValue()}
        </span>
      ),
    },
    {
      accessorKey: 'sex',
      header: 'Sex',
      cell: ({ row }) => {
        const sex = row.original.sex?.sex
        return (
          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
            sex === 'Male' ? 'bg-blue-100 text-blue-700' : 'bg-pink-100 text-pink-700'
          }`}>
            {sex || '—'}
          </span>
        )
      },
    },
    {
      accessorKey: 'age_in_months',
      header: 'Age',
      cell: ({ getValue }) => {
        const m = getValue()
        if (m === null || m === undefined) return '—'
        const years = Math.floor(m / 12)
        const months = m % 12
        return (
          <div className="text-sm">
            <span className="font-medium">{m}m</span>
            <span className="text-muted-foreground text-xs ml-1">
              ({years > 0 ? `${years}y ` : ''}{months}m)
            </span>
          </div>
        )
      },
    },
    {
      accessorKey: 'weight',
      header: 'Weight (kg)',
      cell: ({ getValue }) => <span className="text-sm font-medium">{getValue() ?? '—'}</span>,
    },
    {
      accessorKey: 'height',
      header: 'Height (cm)',
      cell: ({ getValue }) => <span className="text-sm font-medium">{getValue() ?? '—'}</span>,
    },
    {
      accessorKey: 'weight_status',
      header: 'Weight Status',
      cell: ({ getValue }) => <WeightStatusBadge status={getValue()} />,
    },
    {
      accessorKey: 'height_status',
      header: 'Height Status',
      cell: ({ getValue }) => <HeightStatusBadge status={getValue()} />,
    },
    {
      accessorKey: 'actual_date',
      header: 'Weighing Date',
      cell: ({ getValue }) => (
        <span className="text-xs text-muted-foreground">{formatDate(getValue())}</span>
      ),
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const child = row.original
        return (
          <div className="flex items-center gap-1">
            <TooltipProvider delayDuration={0}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-blue-500 hover:text-blue-700 hover:bg-blue-50"
                    onClick={() => setDietChild(child)}
                  >
                    <Info className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Diet Recommendation</TooltipContent>
              </Tooltip>

              {!readOnly && (
                <>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-amber-500 hover:text-amber-700 hover:bg-amber-50"
                        onClick={() => onRecalculate?.(child)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Recalculate Status</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                        onClick={() => onEdit?.(child)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Edit</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-red-500 hover:text-red-700 hover:bg-red-50"
                        onClick={() => onDelete?.(child)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Delete</TooltipContent>
                  </Tooltip>
                </>
              )}
            </TooltipProvider>
          </div>
        )
      },
    },
  ], [readOnly, onEdit, onDelete, onRecalculate])

  const table = useReactTable({
    data,
    columns,
    state: { globalFilter, sorting },
    onGlobalFilterChange: setGlobalFilter,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 15 } },
  })

  return (
    <div className="space-y-4">
      {/* Search */}
      <div className="flex items-center gap-3">
        <Input
          placeholder="Search by name, zone, status..."
          value={globalFilter}
          onChange={(e) => setGlobalFilter(e.target.value)}
          className="max-w-sm"
        />
        <span className="text-sm text-muted-foreground ml-auto">
          {table.getFilteredRowModel().rows.length} record{table.getFilteredRowModel().rows.length !== 1 ? 's' : ''}
        </span>
      </div>

      {/* Table */}
      <div className="rounded-lg border bg-white overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b">
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th
                      key={header.id}
                      className="px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider whitespace-nowrap"
                    >
                      {header.isPlaceholder ? null : (
                        <button
                          className={`flex items-center gap-1 hover:text-slate-900 transition-colors ${
                            header.column.getCanSort() ? 'cursor-pointer' : 'cursor-default'
                          }`}
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          {header.column.getCanSort() && (
                            <span className="text-slate-400">
                              {header.column.getIsSorted() === 'asc' ? (
                                <ChevronUp className="h-3 w-3" />
                              ) : header.column.getIsSorted() === 'desc' ? (
                                <ChevronDown className="h-3 w-3" />
                              ) : (
                                <ChevronsUpDown className="h-3 w-3" />
                              )}
                            </span>
                          )}
                        </button>
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {isLoading ? (
                Array.from({ length: 8 }).map((_, i) => (
                  <tr key={i} className="border-b">
                    {columns.map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <Skeleton className="h-4 w-full" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="text-center py-12 text-muted-foreground">
                    No records found.
                  </td>
                </tr>
              ) : (
                <AnimatePresence mode="popLayout">
                  {table.getRowModel().rows.map((row, idx) => (
                    <motion.tr
                      key={row.id}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: idx * 0.02, duration: 0.2 }}
                      className="border-b hover:bg-slate-50/70 transition-colors"
                    >
                      {row.getVisibleCells().map((cell) => (
                        <td key={cell.id} className="px-4 py-3">
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </td>
                      ))}
                    </motion.tr>
                  ))}
                </AnimatePresence>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount() || 1}
        </p>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.previousPage()}
            disabled={!table.getCanPreviousPage()}
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => table.nextPage()}
            disabled={!table.getCanNextPage()}
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Diet Recommendation Dialog */}
      <DietDialog child={dietChild} onClose={() => setDietChild(null)} />
    </div>
  )
}

function DietDialog({ child, onClose }) {
  if (!child) return null
  const recs = getDietRecommendation(child.weight_status, child.height_status)
  return (
    <Dialog open={!!child} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Diet Recommendation — {child.childs_name}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 mt-2">
          <div className="flex gap-3 text-sm">
            <div className="flex-1 bg-slate-50 rounded-lg p-3">
              <p className="text-xs font-semibold text-slate-500 mb-1">Weight Status</p>
              <WeightStatusBadge status={child.weight_status} />
            </div>
            <div className="flex-1 bg-slate-50 rounded-lg p-3">
              <p className="text-xs font-semibold text-slate-500 mb-1">Height Status</p>
              <HeightStatusBadge status={child.height_status} />
            </div>
          </div>
          <div className="space-y-2">
            {recs.map((rec, i) => (
              <div key={i} className="flex gap-2 text-sm bg-blue-50 border border-blue-100 rounded-lg p-3">
                <span className="text-blue-500 mt-0.5 flex-shrink-0">•</span>
                <p className="text-slate-700 leading-relaxed">{rec}</p>
              </div>
            ))}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
