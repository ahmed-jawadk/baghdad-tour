<script setup lang="ts">
import { defineAsyncComponent, ref, shallowRef, watchEffect } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSettings } from '@/stores/settings.ts'
import type { Spot } from '@/ui/shared/spot.ts'

// Each view is its own download, so the 3D engine doesn't wait for the flat map and the other way round.
const CityScreen = defineAsyncComponent(() => import('@/ui/city/CityScreen.vue'))
const MapScreen = defineAsyncComponent(() => import('@/ui/map/MapScreen.vue'))

const settings = useSettings()
const { locale } = useI18n()
watchEffect(() => {
  locale.value = settings.language
})

const view = ref<'city' | 'map'>(location.hash === '#map' ? 'map' : 'city')
const spot = shallowRef<Spot | null>(null)

function leaveTo(next: 'city' | 'map', from: Spot | null): void {
  spot.value = from
  view.value = next
}
</script>

<template>
  <CityScreen v-if="view === 'city'" :from="spot" @leave="leaveTo('map', $event)" />
  <MapScreen v-else :from="spot" @leave="leaveTo('city', $event)" />
</template>
