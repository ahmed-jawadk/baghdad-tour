<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { MapView, type Selection } from '@/engine/map/map-view.ts'
import type { CityIndex } from '@/engine/world/city-data.ts'
import type { Location } from '@/engine/world/locate.ts'
import { formatName } from '@/shared/streets.ts'
import type { StartingPlace } from '@/shared/world.ts'
import { useSettings } from '@/stores/settings.ts'
import MapMenu from './MapMenu.vue'
import SelectionCard from './SelectionCard.vue'

const { t } = useI18n()
const settings = useSettings()
const canvas = useTemplateRef('canvas')
const city = shallowRef<CityIndex | null>(null)
const centre = shallowRef<Location | null>(null)
const selection = shallowRef<Selection | null>(null)
const error = ref('')
const menuOpen = ref(matchMedia('(min-width: 768px)').matches)
// The engine lives outside Vue's reactive state on purpose: watching it would be slow.
let map: MapView | null = null

onMounted(() => {
  if (!canvas.value) return
  map = new MapView(canvas.value, `${import.meta.env.BASE_URL}world/`)
  map.events.on('ready', (value) => (city.value = value))
  map.events.on('centre', (value) => (centre.value = value))
  map.events.on('select', (value) => (selection.value = value))
  map.events.on('error', (value) => (error.value = value))
  map.setLanguage(settings.language)
  map.showNames(settings.names)
})
onBeforeUnmount(() => map?.dispose())
watch(
  () => settings.language,
  (language) => map?.setLanguage(language),
)
watch(
  () => settings.names,
  (names) => map?.showNames(names),
)

function goTo(place: StartingPlace): void {
  map?.flyTo(place.x, place.y)
  if (matchMedia('(max-width: 767px)').matches) menuOpen.value = false
}
</script>

<template>
  <main class="relative h-full">
    <canvas
      ref="canvas"
      class="block size-full cursor-grab touch-none active:cursor-grabbing"
      tabindex="0"
      role="application"
      :aria-label="t('map')"
    />

    <div class="pointer-events-none absolute inset-0 flex flex-col p-3 pb-14 sm:p-4 sm:pb-16">
      <MapMenu
        v-model:open="menuOpen"
        :places="city?.places ?? []"
        :municipalities="city?.districts.municipalities ?? []"
        @go="goTo"
      />
      <SelectionCard
        v-if="selection"
        class="mt-auto self-end"
        :selection="selection"
        @close="map?.clearSelection()"
      />
    </div>

    <div class="absolute end-3 top-3 flex flex-col gap-2 sm:end-4 sm:top-4">
      <div class="flex flex-col overflow-hidden rounded-xl bg-paper shadow-lg">
        <button
          class="size-11 text-xl hover:bg-land"
          :aria-label="t('zoomIn')"
          @click="map?.zoomBy(1)"
        >
          +
        </button>
        <button
          class="size-11 border-t border-line text-xl hover:bg-land"
          :aria-label="t('zoomOut')"
          @click="map?.zoomBy(-1)"
        >
          −
        </button>
      </div>
    </div>

    <p
      v-if="error"
      role="alert"
      class="absolute inset-x-0 top-1/2 mx-auto w-fit max-w-[90vw] rounded-xl bg-paper px-5 py-3 shadow"
    >
      {{ t('failed') }}: <span dir="ltr">{{ error }}</span>
    </p>
    <p
      v-else-if="!city"
      role="status"
      class="absolute inset-x-0 top-1/2 mx-auto w-fit rounded-xl bg-paper px-5 py-3 shadow"
    >
      {{ t('loading') }}
    </p>

    <footer
      class="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 text-xs sm:p-4"
    >
      <p
        v-if="centre"
        class="truncate rounded-lg bg-paper px-3 py-1.5 text-sm font-semibold shadow"
        data-testid="centre"
      >
        {{ centre.area ? formatName(centre.area, settings.language) : t('outside') }}
      </p>
      <a
        class="pointer-events-auto ms-auto shrink-0 rounded bg-paper/80 px-1.5 py-0.5 text-[11px] text-ink hover:underline"
        dir="ltr"
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noopener"
        >© OpenStreetMap contributors</a
      >
    </footer>
  </main>
</template>
