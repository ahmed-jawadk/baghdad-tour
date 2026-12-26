<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { MapView, type Selection } from '@/engine/map/map-view.ts'
import type { CityIndex } from '@/engine/world/city-index.ts'
import type { Location } from '@/engine/world/locate.ts'
import { formatName } from '@/shared/streets.ts'
import type { StartingPlace } from '@/shared/world.ts'
import { useSettings } from '@/stores/settings.ts'
import type { Spot } from '@/ui/shared/spot.ts'
import MapCredit from '@/ui/shared/MapCredit.vue'
import PlacesMenu from '@/ui/shared/PlacesMenu.vue'
import ViewSwitch from '@/ui/shared/ViewSwitch.vue'
import ZoomButtons from '@/ui/shared/ZoomButtons.vue'
import SelectionCard from './SelectionCard.vue'

const props = defineProps<{ from: Spot | null }>()
const emit = defineEmits<{ leave: [spot: Spot | null] }>()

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
  if (props.from) map.jumpTo(props.from.x, props.from.y)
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
      <PlacesMenu
        v-model:open="menuOpen"
        name-switch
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
      <ZoomButtons @zoom="map?.zoomBy($event)" />
      <ViewSwitch to="city" @click="emit('leave', map?.position ?? null)" />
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
      <MapCredit />
    </footer>
  </main>
</template>
