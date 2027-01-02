<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { RadioAction, RadioNow } from '@/engine/radio/radio.ts'
import { formatName } from '@/shared/streets.ts'
import { useSettings } from '@/stores/settings.ts'
import VolumeSlider from './VolumeSlider.vue'

/** The radio beside the speed display: a switch while it is off, a small dial while it is on. */
const props = defineProps<{ now: RadioNow | null }>()
const emit = defineEmits<{ use: [action: RadioAction]; volume: [share: number] }>()

const { t } = useI18n()
const settings = useSettings()

const on = computed(() => props.now !== null && props.now.state !== 'off')
/** The name of the station, and what is wrong with it. */
const title = computed(() => {
  const { now } = props
  if (!now) return ''
  if (now.state === 'unreachable') return t('radioUnreachable')
  const name = formatName(now.station.name, settings.language)
  return now.state === 'silent' ? t('radioSilent', { name }) : name
})
/** Where a station stands on the dial, from 0 to 100. */
const onDial = (place: number): number => ((place + 0.5) / (props.now?.places ?? 1)) * 100
</script>

<template>
  <!-- A click must not take the focus from the city: the next press on Space has to brake and not press the button. -->
  <button
    v-if="!on"
    class="pointer-events-auto flex h-11 items-center gap-2 rounded-2xl bg-ink/70 px-4 text-sm font-medium text-paper shadow-lg hover:bg-ink/85"
    :title="`${t('radio')} (F)`"
    data-testid="radio-switch"
    @mousedown.prevent
    @click="emit('use', 'switch')"
  >
    <svg
      viewBox="0 0 24 24"
      class="size-5"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="8.5" width="18" height="11" rx="2.5" />
      <path d="M7 8.5 17 4M13.5 12h4.5M13.5 15.8h4.5" />
      <circle cx="8.3" cy="14" r="2.4" />
    </svg>
    {{ t('radio') }}
  </button>
  <!-- Never mirrored: on a dial the stations go from left to right, and Q is left of E. -->
  <section
    v-else-if="now"
    class="pointer-events-auto w-full max-w-72 min-w-0 rounded-2xl bg-ink/70 px-1 pt-1.5 text-paper shadow-lg"
    dir="ltr"
    :aria-label="t('radio')"
    :data-state="now.state"
    data-testid="radio"
  >
    <p
      class="truncate px-2 text-center text-base/6 font-semibold transition-opacity"
      :class="{ 'opacity-70': now.state !== 'playing' }"
      dir="auto"
      data-testid="station"
    >
      {{ title }}
    </p>
    <p class="sr-only" role="status">
      {{ title }} {{ now.state === 'tuning' ? t('radioTuning') : '' }}
    </p>
    <div class="flex items-center">
      <button
        class="flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-paper/15 active:bg-paper/25"
        :aria-label="t('previousStation')"
        :title="`${t('previousStation')} (Q)`"
        @mousedown.prevent
        @click="emit('use', 'previous')"
      >
        <svg viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true">
          <path d="M17.5 5.5v13L8.5 12zM6 5.5h2v13H6z" />
        </svg>
      </button>
      <div class="relative h-3 min-w-0 flex-1" aria-hidden="true">
        <span
          v-for="place in now.places"
          :key="place"
          class="absolute bottom-0 h-1.5 w-px bg-paper/60"
          :style="{ left: `${onDial(place - 1)}%` }"
        />
        <span class="absolute inset-x-0 bottom-0 h-px bg-paper/40" />
        <span
          class="absolute inset-y-0 w-0.5 -translate-x-px rounded-full bg-[#ffb454] transition-[left] duration-300 ease-out motion-reduce:transition-none"
          :class="{ 'animate-pulse motion-reduce:animate-none': now.state === 'tuning' }"
          :style="{ left: `${onDial(now.place)}%` }"
        />
      </div>
      <button
        class="flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-paper/15 active:bg-paper/25"
        :aria-label="t('nextStation')"
        :title="`${t('nextStation')} (E)`"
        @mousedown.prevent
        @click="emit('use', 'next')"
      >
        <svg viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true">
          <path d="M6.5 5.5v13l9-6.5zM16 5.5h2v13h-2z" />
        </svg>
      </button>
      <button
        class="flex size-11 shrink-0 items-center justify-center rounded-xl hover:bg-paper/15 active:bg-paper/25"
        :aria-label="t('radioOff')"
        :title="`${t('radioOff')} (F)`"
        @mousedown.prevent
        @click="emit('use', 'switch')"
      >
        <svg
          viewBox="0 0 24 24"
          class="size-5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.9"
          stroke-linecap="round"
          aria-hidden="true"
        >
          <path d="M12 3.5v8M7.3 6.6a7.5 7.5 0 1 0 9.4 0" />
        </svg>
      </button>
    </div>
    <VolumeSlider
      class="h-8 px-3 pb-1.5 accent-[#ffb454]"
      :label="t('radioVolume')"
      :title="`${t('radioVolume')} (Z / X)`"
      :volume="now.volume"
      @change="emit('volume', $event)"
    />
  </section>
</template>
