<template>
  <HalamanKosong judul="Arus Kas" deskripsi="Laporan keuangan komunitas" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['LAPORAN_KEUANGAN'] })
useHead({ title: 'Arus Kas' })
</script>
