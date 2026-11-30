<template>
  <HalamanKosong judul="Periode Iuran" deskripsi="Periode penagihan iuran" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['IURAN_KELOLA'] })
useHead({ title: 'Periode Iuran' })
</script>
