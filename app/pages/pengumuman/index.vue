<template>
  <HalamanKosong judul="Pengumuman" deskripsi="Informasi terbaru untuk anggota" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['PENGUMUMAN_LIHAT'] })
useHead({ title: 'Pengumuman' })
</script>
