<template>
  <HalamanKosong judul="Dashboard" deskripsi="Ringkasan sesuai peran Anda" />
</template>

<script setup lang="ts">
// TODO (KF-13, Sprint 1 kerangka, Sprint 3 lengkap): StatCard/ChartCard setelah kontrak GET /dashboard jelas
definePageMeta({ permissions: ['DASHBOARD'] })
useHead({ title: 'Dashboard' })
</script>
