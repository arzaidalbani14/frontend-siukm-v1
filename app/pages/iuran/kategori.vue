<template>
  <HalamanKosong judul="Kategori Iuran" deskripsi="Jenis iuran komunitas" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['IURAN_KELOLA'] })
useHead({ title: 'Kategori Iuran' })
</script>
