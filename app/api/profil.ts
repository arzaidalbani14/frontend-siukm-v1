import type { ProfilSaya, UbahProfilBody } from '#shared/types/entitas'

// Endpoint profil pribadi Anggota (KF-03.3). Tidak pernah mengirim id_anggota dari klien.
export const profilApi = {
  ambil: () => useNuxtApp().$api<ProfilSaya>('/profil'),

  ubah: (body: UbahProfilBody) =>
    useNuxtApp().$api<ProfilSaya>('/profil', { method: 'PUT', body })
}
