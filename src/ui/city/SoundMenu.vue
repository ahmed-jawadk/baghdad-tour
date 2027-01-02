<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSettings } from '@/stores/settings.ts'
import RoundButton from './RoundButton.vue'
import VolumeSlider from './VolumeSlider.vue'

/** The sound button while riding, with the volume of motorcycle and street. The radio has its own slider. */
const { t } = useI18n()
const settings = useSettings()
const open = ref(false)
const root = useTemplateRef('root')
const stop = new AbortController()

function setVolume(volume: number): void {
  settings.volume = volume
  // Whoever moves the slider wants to hear something.
  settings.sound = true
}

onMounted(() => {
  const options = { signal: stop.signal, capture: true }
  // Before the motorcycle hears of it, because there Escape means getting off.
  const close = (event: KeyboardEvent): void => {
    if (!open.value || event.key !== 'Escape') return
    event.stopPropagation()
    open.value = false
    if (root.value?.contains(document.activeElement)) root.value.querySelector('button')?.focus()
  }
  const leave = (event: PointerEvent): void => {
    if (event.target instanceof Node && !root.value?.contains(event.target)) open.value = false
  }
  window.addEventListener('keydown', close, options)
  window.addEventListener('pointerdown', leave, options)
})
onBeforeUnmount(() => stop.abort())
</script>

<template>
  <div ref="root" class="relative">
    <RoundButton :label="t('sound')" :aria-expanded="open" @click="open = !open">
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
      <path v-if="settings.sound" d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" />
      <path v-else d="m16 9.5 5 5m0-5-5 5" />
    </RoundButton>
    <Transition
      enter-active-class="transition duration-150 ease-out motion-reduce:transition-none"
      enter-from-class="scale-95 opacity-0"
      leave-active-class="transition duration-100 ease-in motion-reduce:transition-none"
      leave-to-class="opacity-0"
    >
      <section
        v-if="open"
        class="absolute end-full top-0 z-10 me-2 w-60 origin-top rounded-2xl bg-paper p-3 pb-1.5 shadow-lg"
        :aria-label="t('sound')"
        data-testid="sound-menu"
      >
        <p class="text-sm font-medium">{{ t('streetVolume') }}</p>
        <VolumeSlider
          class="h-11 text-tile accent-tile transition-opacity"
          :class="{ 'opacity-45': !settings.sound }"
          :label="t('streetVolume')"
          :volume="settings.volume"
          @change="setVolume"
        />
        <button
          class="flex h-11 w-full items-center justify-between border-t border-line text-sm font-medium"
          role="switch"
          :aria-checked="settings.sound"
          :title="`${t('allSound')} (M)`"
          @mousedown.prevent
          @click="settings.sound = !settings.sound"
        >
          {{ t('allSound') }}
          <span
            class="flex h-6 w-10 items-center rounded-full px-0.5 transition-colors"
            :class="settings.sound ? 'justify-end bg-tile' : 'justify-start bg-soft/60'"
            aria-hidden="true"
          >
            <span class="size-5 rounded-full bg-paper shadow" />
          </span>
        </button>
      </section>
    </Transition>
  </div>
</template>
