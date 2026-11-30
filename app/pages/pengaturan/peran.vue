<template>
  <HalamanKosong judul="Peran &amp; Hak Akses" deskripsi="Atur peran pengguna" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['ROLE_KELOLA'] })
useHead({ title: 'Peran & Hak Akses' })
</script>
