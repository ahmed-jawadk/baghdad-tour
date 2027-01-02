<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import {
  CityView,
  type CityHere,
  type CityMode,
  type CityNumbers,
} from '@/engine/city/city-view.ts'
import type { RadioNow } from '@/engine/radio/radio.ts'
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
import LandmarkCard from './LandmarkCard.vue'
import NumbersPanel from './NumbersPanel.vue'
import RadioPanel from './RadioPanel.vue'
import RoundButton from './RoundButton.vue'
import SoundMenu from './SoundMenu.vue'
import SpeedDisplay from './SpeedDisplay.vue'
import TouchControls from './TouchControls.vue'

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
/** On a narrow screen the open list needs the whole height, so nothing may cover its last places. */
const besideMenu = computed(() => ({ 'max-md:hidden': menuOpen.value }))
const touched = ref(false)
const arrived = ref(false)
const mode = ref<CityMode>('fly')
const radio = shallowRef<RadioNow | null>(null)
/** The hint for riding goes away with the first real speed. */
const rode = ref(false)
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
    station: settings.station,
    radioVolume: settings.radioVolume,
  })
  city.events.on('ready', (value) => (index.value = value))
  city.events.on('here', (value) => {
    here.value = value
    if ((value.speed ?? 0) > 25) rode.value = true
  })
  city.events.on('mode', (value) => (mode.value = value))
  city.events.on('radio', (value) => {
    // Before anybody touches the volume there is nothing to remember.
    if (radio.value && radio.value.volume !== value.volume) settings.radioVolume = value.volume
    radio.value = value
    if (value.state === 'playing') settings.station = value.station.id
  })
  city.events.on('sound', (on) => (settings.sound = on))
  city.events.on('arrived', () => (arrived.value = true))
  city.events.on('touched', () => (touched.value = true))
  city.events.on('numbers', (value) => (numbers.value = value))
  city.events.on('error', (value) => (error.value = value))
  city.mute = !settings.sound
  city.volume = settings.volume
  if (query.has('measure')) Object.assign(window, { city })
})
onBeforeUnmount(() => city?.dispose())
watch(
  () => settings.sound,
  (on) => {
    if (city) city.mute = !on
  },
)
watch(
  () => settings.volume,
  (share) => {
    if (city) city.volume = share
  },
)

function ride(): void {
  city?.ride()
  // Keys must reach the motorcycle and not the button that was just clicked.
  canvas.value?.focus()
}
function setRadioVolume(share: number): void {
  if (city) city.radioVolume = share
}
function fly(): void {
  city?.leave()
  canvas.value?.focus()
}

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
  <main class="relative h-full" :data-arrived="arrived" :data-mode="mode">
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
      <LandmarkCard v-if="!menuOpen && arrived" :landmark="here?.landmark ?? null" />
      <NumbersPanel v-if="numbers" class="w-fit" :numbers="numbers" />
    </div>

    <div class="absolute end-3 top-3 flex flex-col gap-2 sm:end-4 sm:top-4">
      <template v-if="mode === 'fly'">
        <ZoomButtons @zoom="city?.zoomBy($event)" />
        <CompassButton :heading="here?.heading ?? 0" @click="city?.faceNorth()" />
        <ViewSwitch to="map" @click="emit('leave', city?.position ?? null)" />
      </template>
      <template v-else>
        <RoundButton :label="t('fly')" @click="fly">
          <path d="M3 14.5 21 5l-6.5 15-3-6.5zM11.5 13.5 21 5" />
        </RoundButton>
        <RoundButton :label="t('backToStreet')" @click="city?.rescue()">
          <path d="M5 12a7 7 0 1 0 2.2-5.1M4.5 4v4h4" />
        </RoundButton>
        <SoundMenu />
      </template>
    </div>

    <button
      v-if="index && mode === 'fly'"
      class="absolute inset-x-0 bottom-16 mx-auto flex w-fit items-center gap-3 rounded-2xl bg-tile px-6 py-3.5 text-lg font-semibold text-paper shadow-xl transition-transform hover:brightness-110 active:scale-[0.97]"
      :class="besideMenu"
      data-testid="ride"
      @click="ride"
    >
      <svg
        viewBox="0 0 32 20"
        class="h-6 w-9 rtl:-scale-x-100"
        fill="none"
        stroke="currentColor"
        stroke-width="1.9"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <circle cx="6" cy="14" r="4.6" />
        <circle cx="26" cy="14" r="4.6" />
        <path d="M6 14 11 7h9l6 7M11 7 8.5 5.5M20 7l2-4h3M12 14h7l3-7" />
      </svg>
      {{ t('ride') }}
    </button>
    <p
      v-else-if="mode === 'landing'"
      role="status"
      class="pointer-events-none absolute inset-x-0 bottom-20 mx-auto w-fit rounded-xl bg-ink/75 px-4 py-2 text-sm text-paper"
    >
      {{ t('landing') }}
    </p>

    <Transition leave-active-class="transition-opacity duration-700" leave-to-class="opacity-0">
      <p
        v-if="mode === 'ride' && !rode"
        class="pointer-events-none absolute inset-x-0 top-24 mx-auto max-sm:top-auto max-sm:bottom-64 short:top-32 w-fit max-w-[90vw] rounded-xl bg-ink/75 px-4 py-2 text-center text-sm text-paper"
      >
        {{ t(fingers ? 'hintRideTouch' : 'hintRide') }}
      </p>
    </Transition>

    <div
      v-if="mode === 'ride'"
      class="pointer-events-none absolute inset-x-3 bottom-16 flex flex-col gap-3 sm:inset-x-5"
    >
      <!-- On a phone held sideways, the free place is in the sky and not in front of the rider. -->
      <div
        class="flex items-end justify-end gap-3 short:fixed short:end-18 short:items-start short:top-4 short:w-[calc(100vw-25rem)]"
      >
        <RadioPanel :now="radio" @use="city?.useRadio($event)" @volume="setRadioVolume" />
        <SpeedDisplay :speed="here?.speed ?? 0" class="shrink-0" />
      </div>
      <TouchControls v-if="fingers" @hands="city?.steer($event)" />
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
        v-if="arrived && !touched && mode === 'fly'"
        class="pointer-events-none absolute inset-x-0 bottom-34 mx-auto w-fit max-w-[90vw] rounded-xl bg-ink/75 px-4 py-2 text-center text-sm text-paper"
        :class="besideMenu"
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
