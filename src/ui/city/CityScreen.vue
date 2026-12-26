<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { CityView, type CityHere, type CityNumbers } from '@/engine/city/city-view.ts'
import type { CityIndex } from '@/engine/world/city-index.ts'
import { formatName } from '@/shared/streets.ts'
import type { StartingPlace } from '@/shared/world.ts'
import { useSettings } from '@/stores/settings.ts'
import MapCredit from '@/ui/shared/MapCredit.vue'
import PlacesMenu from '@/ui/shared/PlacesMenu.vue'
import ViewSwitch from '@/ui/shared/ViewSwitch.vue'
import ZoomButtons from '@/ui/shared/ZoomButtons.vue'
import type { Spot } from '@/ui/shared/spot.ts'
import CompassButton from './CompassButton.vue'
import NumbersPanel from './NumbersPanel.vue'

const props = defineProps<{ from: Spot | null }>()
const emit = defineEmits<{ leave: [spot: Spot | null] }>()

const { t } = useI18n()
const settings = useSettings()
const canvas = useTemplateRef('canvas')
const index = shallowRef<CityIndex | null>(null)
const here = shallowRef<CityHere | null>(null)
const numbers = shallowRef<CityNumbers | null>(null)
const error = ref('')
const menuOpen = ref(false)
const touched = ref(false)
const arrived = ref(false)
const fingers = matchMedia('(pointer: coarse)').matches
// The engine lives outside Vue's reactive state on purpose: watching it would be slow.
let city: CityView | null = null

onMounted(() => {
  if (!canvas.value) return
  const query = new URLSearchParams(location.search)
  const quality = query.get('quality') ?? (fingers ? 'low' : 'high')
  city = new CityView(canvas.value, {
    worldRoot: `${import.meta.env.BASE_URL}world/`,
    quality: quality === 'low' ? 'low' : 'high',
    forceWebGL: query.get('renderer') === 'webgl',
    measure: query.has('measure'),
    from: props.from,
    calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
  })
  city.events.on('ready', (value) => (index.value = value))
  city.events.on('here', (value) => (here.value = value))
  city.events.on('arrived', () => (arrived.value = true))
  city.events.on('touched', () => (touched.value = true))
  city.events.on('numbers', (value) => (numbers.value = value))
  city.events.on('error', (value) => (error.value = value))
  if (query.has('measure')) Object.assign(window, { city })
})
onBeforeUnmount(() => city?.dispose())

const label = computed(() => {
  const { area, street } = here.value ?? {}
  return [street, area].flatMap((name) => (name ? [formatName(name, settings.language)] : []))
})

function goTo(place: StartingPlace): void {
  city?.flyTo(place)
  menuOpen.value = false
}
</script>

<template>
  <main class="relative h-full" :data-arrived="arrived">
    <canvas
      ref="canvas"
      class="block size-full cursor-grab touch-none outline-none active:cursor-grabbing"
      tabindex="0"
      role="application"
      :aria-label="t('city')"
    />

    <div class="pointer-events-none absolute inset-0 flex flex-col gap-3 p-3 pb-14 sm:p-4 sm:pb-16">
      <PlacesMenu
        v-model:open="menuOpen"
        :places="index?.places ?? []"
        :municipalities="index?.districts.municipalities ?? []"
        @go="goTo"
      />
      <NumbersPanel v-if="numbers" class="w-fit" :numbers="numbers" />
    </div>

    <div class="absolute end-3 top-3 flex flex-col gap-2 sm:end-4 sm:top-4">
      <ZoomButtons @zoom="city?.zoomBy($event)" />
      <CompassButton :heading="here?.heading ?? 0" @click="city?.faceNorth()" />
      <ViewSwitch to="map" @click="emit('leave', city?.position ?? null)" />
    </div>

    <p
      v-if="error"
      role="alert"
      class="absolute inset-x-0 top-1/2 mx-auto w-fit max-w-[90vw] rounded-xl bg-paper px-5 py-3 shadow"
    >
      {{ t('failed') }}: <span dir="ltr">{{ error }}</span>
    </p>
    <p
      v-else-if="!index"
      role="status"
      class="absolute inset-x-0 top-1/2 mx-auto w-fit rounded-xl bg-paper px-5 py-3 shadow"
    >
      {{ t('loading') }}
    </p>
    <Transition leave-active-class="transition-opacity duration-500" leave-to-class="opacity-0">
      <p
        v-if="arrived && !touched"
        class="pointer-events-none absolute inset-x-0 bottom-16 mx-auto w-fit max-w-[90vw] rounded-xl bg-ink/75 px-4 py-2 text-center text-sm text-paper"
      >
        {{ t(fingers ? 'hintTouch' : 'hintMouse') }}
      </p>
    </Transition>

    <footer
      class="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-3 text-xs sm:p-4"
    >
      <p
        v-if="here"
        class="min-w-0 truncate rounded-lg bg-paper px-3 py-1.5 text-sm shadow"
        data-testid="here"
      >
        <template v-if="label.length">
          <span
            v-for="(name, i) in label"
            :key="i"
            :class="i === 0 ? 'font-semibold' : 'text-soft'"
          >
            {{ i > 0 ? ` · ${name}` : name }}
          </span>
        </template>
        <template v-else>{{ t('outside') }}</template>
      </p>
      <MapCredit />
    </footer>
  </main>
</template>
