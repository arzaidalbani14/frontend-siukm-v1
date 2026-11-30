<template>
  <HalamanKosong judul="Daftar Kegiatan" deskripsi="Jadwal kegiatan komunitas" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['KEGIATAN_LIHAT'] })
useHead({ title: 'Daftar Kegiatan' })
</script>
