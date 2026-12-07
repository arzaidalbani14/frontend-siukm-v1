<template>
  <UAlert
    v-if="ringkas"
    color="warning"
    variant="subtle"
    icon="i-lucide-user-x"
    title="Keanggotaan tidak aktif"
    :description="pesan || 'Keanggotaan Anda sedang berstatus tidak aktif. Silakan hubungi pengurus UKM untuk pengaktifan kembali.'"
  />

  <UCard v-else class="border-t-3 border-t-emas-400">
    <div class="py-8 text-center space-y-4">
      <span class="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emas-200/80 text-emas-700 ring-1 ring-emas-400/75">
        <UIcon name="i-lucide-user-x" class="size-7" />
      </span>
      <div class="mx-auto max-w-md space-y-1.5">
        <h2 class="text-lg font-bold text-highlighted">
          Keanggotaan Anda Tidak Aktif
        </h2>
        <p class="text-sm text-muted">
          {{ pesan || 'Keanggotaan Anda tidak aktif. Silakan hubungi pengurus untuk mengaktifkan kembali akses fitur anggota penuh.' }}
        </p>
      </div>
      <div class="flex flex-wrap items-center justify-center gap-2 pt-1">
        <UButton to="/profil" color="primary" variant="soft" icon="i-lucide-user" label="Lihat Profil Saya" size="sm" />
        <UButton to="/pengumuman" color="neutral" variant="outline" icon="i-lucide-megaphone" label="Lihat Pengumuman" size="sm" />
        <UButton to="/kegiatan" color="neutral" variant="outline" icon="i-lucide-calendar-days" label="Jadwal Kegiatan" size="sm" />
      </div>
    </div>
  </UCard>
</template>

<script setup lang="ts">
// Tampilan khusus keadaan 403 ketika Anggota berstatus keanggotaan `NONAKTIF` (docs/fe.md 12.6 & 13.1).
withDefaults(defineProps<{
  pesan?: string | null
  ringkas?: boolean
}>(), {
  pesan: null,
  ringkas: false
})
</script>
