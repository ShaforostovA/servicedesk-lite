<script setup lang="ts">
definePageMeta({middleware:['auth']})
await navigateTo('/', {replace:true,redirectCode:302})
</script>
<template><div/></template>
