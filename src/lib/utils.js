import { clsx } from "clsx"
import { twMerge } from "tailwind-merge"
import { differenceInMonths, parseISO, isValid } from "date-fns"

export function cn(...inputs) {
  return twMerge(clsx(inputs))
}

/**
 * Calculate age in months from birthdate to a reference date
 */
export function calcAgeInMonths(birthdate, referenceDate = new Date()) {
  const birth = typeof birthdate === 'string' ? parseISO(birthdate) : birthdate
  const ref = typeof referenceDate === 'string' ? parseISO(referenceDate) : referenceDate
  if (!isValid(birth)) return null
  return differenceInMonths(ref, birth)
}

/**
 * Format a date string to readable format
 */
export function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr
  if (!isValid(d)) return '—'
  return d.toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' })
}

/**
 * Map status codes to human-readable labels
 */
export const WEIGHT_STATUS_LABELS = {
  SUW: 'Severely Underweight',
  UW: 'Underweight',
  N: 'Normal',
  OW: 'Overweight',
}

export const HEIGHT_STATUS_LABELS = {
  SST: 'Severely Stunted',
  ST: 'Stunted',
  N: 'Normal',
  T: 'Tall',
}

export const WEIGHT_LENGTH_STATUS_LABELS = {
  WO: 'Wasted',
  N: 'Normal',
  OB: 'Obese',
}

export const ZONES = ['Zone 1', 'Zone 2', 'Zone 3', 'Zone 4', 'Zone 5', 'Zone 6', 'Zone 7']

export function getWeightStatusColor(status) {
  const map = {
    SUW: 'bg-red-100 text-red-800 border-red-200',
    UW: 'bg-amber-100 text-amber-800 border-amber-200',
    N: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    OW: 'bg-purple-100 text-purple-800 border-purple-200',
  }
  return map[status] || 'bg-gray-100 text-gray-800 border-gray-200'
}

export function getHeightStatusColor(status) {
  const map = {
    SST: 'bg-red-100 text-red-800 border-red-200',
    ST: 'bg-amber-100 text-amber-800 border-amber-200',
    N: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    T: 'bg-blue-100 text-blue-800 border-blue-200',
  }
  return map[status] || 'bg-gray-100 text-gray-800 border-gray-200'
}
