<template>
  <HalamanKosong judul="Transaksi" deskripsi="Pencatatan pembayaran iuran" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['IURAN_KELOLA'] })
useHead({ title: 'Transaksi' })
</script>
