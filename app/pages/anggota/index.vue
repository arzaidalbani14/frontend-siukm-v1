<template>
  <HalamanKosong judul="Daftar Anggota" deskripsi="Kelola data anggota komunitas" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['ANGGOTA_KELOLA'] })
useHead({ title: 'Daftar Anggota' })
</script>
