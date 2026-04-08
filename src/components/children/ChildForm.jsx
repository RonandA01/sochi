import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { format } from 'date-fns'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useUpsertChild } from '@/hooks/useChildren'
import { useAuthStore } from '@/store/authStore'
import { ZONES } from '@/lib/utils'

const schema = z.object({
  zone: z.string().min(1, 'Zone is required'),
  mothers_name: z.string().min(1, "Mother's name is required"),
  childs_name: z.string().min(1, "Child's name is required"),
  sex_id: z.string().min(1, 'Sex is required'),
  ind_id: z.string().min(1, 'Indigenous status is required'),
  birthdate: z.string().min(1, 'Birthdate is required'),
  actual_date: z.string().min(1, 'Weighing date is required'),
  weight: z.coerce.number().positive('Weight must be positive'),
  height: z.coerce.number().positive('Height must be positive'),
})

// Default sex/indigenous IDs — must match your Supabase seed data
const SEX_OPTIONS = [
  { value: '1', label: 'Male', code: 'M' },
  { value: '2', label: 'Female', code: 'F' },
]
const IND_OPTIONS = [
  { value: '1', label: 'Yes', },
  { value: '2', label: 'No' },
]

export default function ChildForm({ open, onClose, child }) {
  const user = useAuthStore(s => s.user)
  const { mutate, isPending } = useUpsertChild()

  const {
    register, handleSubmit, reset, setValue, watch,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) })

  useEffect(() => {
    if (child) {
      reset({
        zone: child.zone || '',
        mothers_name: child.mothers_name || '',
        childs_name: child.childs_name || '',
        sex_id: String(child.sex_id) || '',
        ind_id: String(child.ind_id) || '',
        birthdate: child.birthdate ? format(new Date(child.birthdate), 'yyyy-MM-dd') : '',
        actual_date: child.actual_date ? format(new Date(child.actual_date), 'yyyy-MM-dd') : '',
        weight: child.weight || '',
        height: child.height || '',
      })
    } else {
      reset({
        zone: '', mothers_name: '', childs_name: '',
        sex_id: '', ind_id: '', birthdate: '', actual_date: '',
        weight: '', height: '',
      })
    }
  }, [child, open])

  const onSubmit = (data) => {
    const sexOpt = SEX_OPTIONS.find(s => s.value === data.sex_id)
    mutate({
      childData: {
        ...data,
        sex_id: parseInt(data.sex_id),
        ind_id: parseInt(data.ind_id),
        user_id: user?.id,
        sexCode: sexOpt?.code || 'M',
      },
      childId: child?.child_id,
    }, {
      onSuccess: () => onClose(),
    })
  }

  const watchedZone = watch('zone')
  const watchedSex = watch('sex_id')
  const watchedInd = watch('ind_id')

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{child ? 'Edit Child Record' : 'Add New Child Record'}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Zone */}
            <div className="space-y-1.5">
              <Label>Zone *</Label>
              <Select value={watchedZone} onValueChange={(v) => setValue('zone', v)}>
                <SelectTrigger className={errors.zone ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Select zone" />
                </SelectTrigger>
                <SelectContent>
                  {ZONES.map(z => (
                    <SelectItem key={z} value={z}>{z}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.zone && <p className="text-xs text-destructive">{errors.zone.message}</p>}
            </div>

            {/* Sex */}
            <div className="space-y-1.5">
              <Label>Sex *</Label>
              <Select value={watchedSex} onValueChange={(v) => setValue('sex_id', v)}>
                <SelectTrigger className={errors.sex_id ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Select sex" />
                </SelectTrigger>
                <SelectContent>
                  {SEX_OPTIONS.map(s => (
                    <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.sex_id && <p className="text-xs text-destructive">{errors.sex_id.message}</p>}
            </div>

            {/* Mother's name */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Mother's Full Name *</Label>
              <Input
                {...register('mothers_name')}
                placeholder="e.g. Maria Santos"
                className={errors.mothers_name ? 'border-destructive' : ''}
              />
              {errors.mothers_name && <p className="text-xs text-destructive">{errors.mothers_name.message}</p>}
            </div>

            {/* Child's name */}
            <div className="space-y-1.5 sm:col-span-2">
              <Label>Child's Full Name *</Label>
              <Input
                {...register('childs_name')}
                placeholder="e.g. Juan Santos Jr."
                className={errors.childs_name ? 'border-destructive' : ''}
              />
              {errors.childs_name && <p className="text-xs text-destructive">{errors.childs_name.message}</p>}
            </div>

            {/* Birthdate */}
            <div className="space-y-1.5">
              <Label>Date of Birth *</Label>
              <Input
                type="date"
                {...register('birthdate')}
                className={errors.birthdate ? 'border-destructive' : ''}
              />
              {errors.birthdate && <p className="text-xs text-destructive">{errors.birthdate.message}</p>}
            </div>

            {/* Actual/Weighing date */}
            <div className="space-y-1.5">
              <Label>Date of Weighing *</Label>
              <Input
                type="date"
                {...register('actual_date')}
                className={errors.actual_date ? 'border-destructive' : ''}
              />
              {errors.actual_date && <p className="text-xs text-destructive">{errors.actual_date.message}</p>}
            </div>

            {/* Weight */}
            <div className="space-y-1.5">
              <Label>Weight (kg) *</Label>
              <Input
                type="number"
                step="0.1"
                {...register('weight')}
                placeholder="e.g. 8.5"
                className={errors.weight ? 'border-destructive' : ''}
              />
              {errors.weight && <p className="text-xs text-destructive">{errors.weight.message}</p>}
            </div>

            {/* Height */}
            <div className="space-y-1.5">
              <Label>Height (cm) *</Label>
              <Input
                type="number"
                step="0.1"
                {...register('height')}
                placeholder="e.g. 75.0"
                className={errors.height ? 'border-destructive' : ''}
              />
              {errors.height && <p className="text-xs text-destructive">{errors.height.message}</p>}
            </div>

            {/* Indigenous */}
            <div className="space-y-1.5">
              <Label>Indigenous People? *</Label>
              <Select value={watchedInd} onValueChange={(v) => setValue('ind_id', v)}>
                <SelectTrigger className={errors.ind_id ? 'border-destructive' : ''}>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {IND_OPTIONS.map(o => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.ind_id && <p className="text-xs text-destructive">{errors.ind_id.message}</p>}
            </div>
          </div>

          <p className="text-xs text-muted-foreground bg-blue-50 border border-blue-100 rounded-md px-3 py-2">
            Nutritional status (weight, height, weight-for-length) will be automatically calculated using WHO Child Growth Standards.
          </p>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Saving...' : child ? 'Update Record' : 'Add Record'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
