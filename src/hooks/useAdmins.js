import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'

export function useAdmins() {
  return useQuery({
    queryKey: ['profiles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
      if (error) throw error
      return data
    },
  })
}

export function useUpsertAdmin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ adminData, userId }) => {
      if (userId) {
        // Update existing profile
        const { error } = await supabase
          .from('profiles')
          .update({
            name: adminData.name,
            role: adminData.role,
            updated_at: new Date().toISOString(),
          })
          .eq('id', userId)
        if (error) throw error

        // Update password if provided
        if (adminData.password) {
          const { error: pwErr } = await supabase.auth.admin.updateUserById(userId, {
            password: adminData.password,
          })
          if (pwErr) throw pwErr
        }
      } else {
        // Create new auth user + profile
        const { data: authData, error: authErr } = await supabase.auth.signUp({
          email: adminData.email,
          password: adminData.password,
          options: {
            data: { name: adminData.name },
          },
        })
        if (authErr) throw authErr

        // Profile is created automatically via trigger (see SQL migration)
        if (authData.user) {
          const { error } = await supabase
            .from('profiles')
            .update({ name: adminData.name, role: adminData.role })
            .eq('id', authData.user.id)
          if (error) throw error
        }
      }
    },
    onSuccess: (_, { userId }) => {
      toast.success(userId ? 'User updated!' : 'User created! Check email for confirmation.')
      qc.invalidateQueries({ queryKey: ['profiles'] })
    },
    onError: (err) => toast.error(err.message),
  })
}

export function useDeleteAdmin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (userId) => {
      const { error } = await supabase.from('profiles').delete().eq('id', userId)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('User deleted.')
      qc.invalidateQueries({ queryKey: ['profiles'] })
    },
    onError: (err) => toast.error(err.message),
  })
}
