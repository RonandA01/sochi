import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { toast } from 'sonner'
import {
  calculateWeightStatus,
  calculateHeightStatus,
  calculateWeightForLengthStatus,
} from '@/lib/healthCalculations'
import { calcAgeInMonths } from '@/lib/utils'

const CHILDREN_QUERY = `
  child_id, zone, mothers_name, childs_name, birthdate, actual_date,
  weight, height, age_in_months, weight_status, height_status,
  weight_for_length_status, is_archived, created_at,
  sex:sex_id(sex_id, sex),
  indigenous:ind_id(ind_id, indigenous),
  profile:user_id(id, name)
`

async function fetchChildren(archived = false) {
  const { data, error } = await supabase
    .from('children')
    .select(CHILDREN_QUERY)
    .eq('is_archived', archived)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}

export function useChildren() {
  return useQuery({
    queryKey: ['children', 'active'],
    queryFn: () => fetchChildren(false),
  })
}

export function useArchivedChildren() {
  return useQuery({
    queryKey: ['children', 'archived'],
    queryFn: () => fetchChildren(true),
  })
}

export function useChildStats() {
  return useQuery({
    queryKey: ['children', 'stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('children')
        .select('weight_status, height_status, zone, is_archived')
      if (error) throw error
      const active = data.filter(c => !c.is_archived)
      const archived = data.filter(c => c.is_archived)

      const weightCounts = { SUW: 0, UW: 0, N: 0, OW: 0 }
      const heightCounts = { SST: 0, ST: 0, N: 0, T: 0 }
      const zoneCounts = {}

      active.forEach(c => {
        if (c.weight_status) weightCounts[c.weight_status] = (weightCounts[c.weight_status] || 0) + 1
        if (c.height_status) heightCounts[c.height_status] = (heightCounts[c.height_status] || 0) + 1
        if (c.zone) zoneCounts[c.zone] = (zoneCounts[c.zone] || 0) + 1
      })

      return {
        total: active.length,
        archived: archived.length,
        weightCounts,
        heightCounts,
        zoneCounts,
      }
    },
  })
}

export function useUpsertChild() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ childData, childId }) => {
      const { birthdate, actual_date, weight, height, sex_id } = childData

      // Auto-calculate age in months
      const age_in_months = actual_date && birthdate
        ? calcAgeInMonths(birthdate, actual_date)
        : childData.age_in_months

      // Auto-calculate nutritional status
      const sexCode = childData.sexCode // 'M' or 'F'
      const weight_status = calculateWeightStatus(parseFloat(weight), age_in_months, sexCode)
      const height_status = calculateHeightStatus(parseFloat(height), age_in_months, sexCode)
      const weight_for_length_status = calculateWeightForLengthStatus(
        parseFloat(weight), parseFloat(height), age_in_months, sexCode
      )

      // Archive if age > 59 months
      const is_archived = age_in_months !== null && age_in_months > 59

      const payload = {
        ...childData,
        age_in_months,
        weight_status,
        height_status,
        weight_for_length_status,
        is_archived,
      }
      delete payload.sexCode

      if (childId) {
        const { error } = await supabase
          .from('children')
          .update({ ...payload, updated_at: new Date().toISOString() })
          .eq('child_id', childId)
        if (error) throw error
      } else {
        const { error } = await supabase.from('children').insert(payload)
        if (error) throw error
      }
    },
    onSuccess: (_, { childId }) => {
      toast.success(childId ? 'Child record updated!' : 'Child record added!')
      qc.invalidateQueries({ queryKey: ['children'] })
    },
    onError: (err) => toast.error(err.message),
  })
}

export function useDeleteChild() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (childId) => {
      const { error } = await supabase.from('children').delete().eq('child_id', childId)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Child record deleted.')
      qc.invalidateQueries({ queryKey: ['children'] })
    },
    onError: (err) => toast.error(err.message),
  })
}

export function useRecalculateStatus() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (child) => {
      const sexCode = child.sex?.sex === 'Male' ? 'M' : 'F'
      const weight_status = calculateWeightStatus(child.weight, child.age_in_months, sexCode)
      const height_status = calculateHeightStatus(child.height, child.age_in_months, sexCode)
      const weight_for_length_status = calculateWeightForLengthStatus(
        child.weight, child.height, child.age_in_months, sexCode
      )
      const { error } = await supabase
        .from('children')
        .update({ weight_status, height_status, weight_for_length_status })
        .eq('child_id', child.child_id)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success('Status recalculated!')
      qc.invalidateQueries({ queryKey: ['children'] })
    },
    onError: (err) => toast.error(err.message),
  })
}
