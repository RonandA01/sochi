import { useAuthStore } from '@/store/authStore'

export function useAuth() {
  const { user, profile, loading, isAdmin, signOut } = useAuthStore()
  return { user, profile, loading, isAdmin: isAdmin(), signOut }
}
