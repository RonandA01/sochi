import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Plus, Pencil, Trash2, Shield, User, Mail, Lock, UserCog } from 'lucide-react'
import Layout from '@/components/layout/Layout'
import Header from '@/components/layout/Header'
import ConfirmDialog from '@/components/common/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useAdmins, useUpsertAdmin, useDeleteAdmin } from '@/hooks/useAdmins'
import { useAuth } from '@/hooks/useAuth'
import { formatDate } from '@/lib/utils'
import { toast } from 'sonner'

const addSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  role: z.enum(['admin', 'health_worker']),
})

const editSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  role: z.enum(['admin', 'health_worker']),
  password: z.string().optional(),
})

export default function AdminManagement() {
  const { data: admins = [], isLoading } = useAdmins()
  const upsertMutation = useUpsertAdmin()
  const deleteMutation = useDeleteAdmin()
  const { profile: currentUser } = useAuth()

  const [formOpen, setFormOpen] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const isEditing = !!editTarget
  const schema = isEditing ? editSchema : addSchema

  const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { role: 'health_worker' },
  })

  const watchedRole = watch('role')

  const openAdd = () => {
    reset({ name: '', email: '', password: '', role: 'health_worker' })
    setEditTarget(null)
    setFormOpen(true)
  }

  const openEdit = (admin) => {
    reset({ name: admin.name || '', role: admin.role || 'health_worker', password: '' })
    setEditTarget(admin)
    setFormOpen(true)
  }

  const onSubmit = (data) => {
    const payload = isEditing
      ? { adminData: { name: data.name, role: data.role, password: data.password || undefined }, userId: editTarget.id }
      : { adminData: data }

    upsertMutation.mutate(payload, {
      onSuccess: () => { setFormOpen(false); setEditTarget(null) },
    })
  }

  return (
    <Layout>
      <Header
        title="Manage Users"
        subtitle="Administrators and health workers"
        actions={
          <Button size="sm" onClick={openAdd}>
            <Plus className="h-4 w-4 mr-1" />
            Add User
          </Button>
        }
      />

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="p-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {isLoading
            ? Array.from({ length: 6 }).map((_, i) => (
                <Card key={i} className="border shadow-sm">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-11 w-11 rounded-full" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-48" />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            : (
              <AnimatePresence mode="popLayout">
                {admins.map((admin, idx) => {
                  const initials = admin.name
                    ? admin.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
                    : '?'
                  const isCurrentUser = admin.id === currentUser?.id
                  const isAdmin = admin.role === 'admin'

                  return (
                    <motion.div
                      key={admin.id}
                      initial={{ opacity: 0, scale: 0.97 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      transition={{ delay: idx * 0.04, duration: 0.2 }}
                    >
                      <Card className="border shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="p-5">
                          <div className="flex items-start gap-3">
                            <Avatar className="h-11 w-11 flex-shrink-0">
                              <AvatarFallback className={`text-sm font-semibold ${isAdmin ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                                {initials}
                              </AvatarFallback>
                            </Avatar>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className="font-semibold text-sm truncate">{admin.name || 'Unnamed'}</p>
                                {isCurrentUser && (
                                  <span className="text-[10px] bg-blue-100 text-blue-600 px-1.5 py-0.5 rounded-full font-medium">You</span>
                                )}
                              </div>
                              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                {isAdmin
                                  ? <><Shield className="w-3 h-3 text-blue-500" /> Administrator</>
                                  : <><User className="w-3 h-3" /> Health Worker</>
                                }
                              </p>
                              <p className="text-xs text-muted-foreground mt-1">
                                Joined {formatDate(admin.created_at)}
                              </p>
                            </div>

                            {!isCurrentUser && (
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-slate-500 hover:text-slate-700"
                                  onClick={() => openEdit(admin)}
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-red-400 hover:text-red-600 hover:bg-red-50"
                                  onClick={() => setDeleteTarget(admin)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            )
          }
        </div>
      </motion.div>

      {/* Add/Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={(v) => !v && setFormOpen(false)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCog className="w-5 h-5" />
              {isEditing ? 'Edit User' : 'Add New User'}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 mt-2">
            <div className="space-y-1.5">
              <Label>Full Name *</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  {...register('name')}
                  placeholder="e.g. Maria Santos"
                  className={`pl-9 ${errors.name ? 'border-destructive' : ''}`}
                />
              </div>
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>

            {!isEditing && (
              <div className="space-y-1.5">
                <Label>Email Address *</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="email"
                    {...register('email')}
                    placeholder="user@cadlan.gov.ph"
                    className={`pl-9 ${errors.email ? 'border-destructive' : ''}`}
                  />
                </div>
                {errors.email && <p className="text-xs text-destructive">{errors.email.message}</p>}
              </div>
            )}

            <div className="space-y-1.5">
              <Label>{isEditing ? 'New Password (leave blank to keep)' : 'Password *'}</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  type="password"
                  {...register('password')}
                  placeholder={isEditing ? '••••••••' : 'Minimum 6 characters'}
                  className={`pl-9 ${errors.password ? 'border-destructive' : ''}`}
                />
              </div>
              {errors.password && <p className="text-xs text-destructive">{errors.password.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label>Role *</Label>
              <Select value={watchedRole} onValueChange={(v) => setValue('role', v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="health_worker">Health Worker</SelectItem>
                  <SelectItem value="admin">Administrator</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={upsertMutation.isPending}>
                {upsertMutation.isPending ? 'Saving...' : isEditing ? 'Update User' : 'Create User'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete User Account?"
        description={`This will permanently delete the account for "${deleteTarget?.name}". They will no longer be able to sign in.`}
        confirmLabel="Delete User"
        onConfirm={() => {
          deleteMutation.mutate(deleteTarget.id, {
            onSuccess: () => setDeleteTarget(null),
            onError: () => setDeleteTarget(null),
          })
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </Layout>
  )
}
