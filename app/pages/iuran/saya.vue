<template>
  <HalamanKosong judul="Iuran Saya" deskripsi="Riwayat dan status iuran Anda" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['IURAN_PRIBADI'] })
useHead({ title: 'Iuran Saya' })
</script>
