<template><div /></template>

<script setup lang="ts">
// Send to a bank now lives on the Send page.
definePageMeta({ layout: 'dash', middleware: 'auth', redirect: '/send?via=bank' })
</script>
