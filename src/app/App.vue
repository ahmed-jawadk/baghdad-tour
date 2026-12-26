<script setup lang="ts">
import { watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSettings } from '@/stores/settings.ts'
import MapScreen from '@/ui/map/MapScreen.vue'

const settings = useSettings()
const { locale } = useI18n()
watchEffect(() => {
  locale.value = settings.language
})
</script>

<template>
  <MapScreen />
</template>
