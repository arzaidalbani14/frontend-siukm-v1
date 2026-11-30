<template>
  <HalamanKosong judul="Tagihan" deskripsi="Status tagihan iuran anggota" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['IURAN_KELOLA'] })
useHead({ title: 'Tagihan' })
</script>
