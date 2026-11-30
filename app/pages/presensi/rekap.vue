<template>
  <HalamanKosong judul="Rekap Kehadiran" deskripsi="Rekap presensi per kegiatan dan periode" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['PRESENSI_KELOLA', 'LAPORAN_PRESENSI'] })
useHead({ title: 'Rekap Kehadiran' })
</script>
