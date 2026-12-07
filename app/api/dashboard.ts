import type { DashboardRespons } from '#shared/types/entitas'

// Endpoint dashboard ringkasan beranda sesuai peran (KF-13).
export const dashboardApi = {
  ambil: () => useNuxtApp().$api<DashboardRespons>('/dashboard')
}
