<template>
  <HalamanKosong judul="Profil Saya" deskripsi="Data pribadi Anda" />
</template>

<script setup lang="ts">
definePageMeta({ permissions: ['ANGGOTA_PROFIL'] })
useHead({ title: 'Profil Saya' })
</script>
