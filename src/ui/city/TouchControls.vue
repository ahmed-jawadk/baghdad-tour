<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useI18n } from 'vue-i18n'

/** Steering with the left thumb, throttle and brake with the right one. Never mirrored: a handlebar isn't either. */
export interface Hands {
  readonly throttle: number
  readonly brake: number
  readonly steer: number
}
const emit = defineEmits<{ hands: [hands: Hands] }>()
const { t } = useI18n()

const hands = reactive({ throttle: 0, brake: 0, steer: 0 })
const thumb = ref<number | null>(null)
let start = 0
/** Pixels from the middle to full steering. */
const REACH = 62

function change(part: Partial<Hands>): void {
  Object.assign(hands, part)
  emit('hands', { ...hands })
}

function grab(event: PointerEvent): void {
  ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
  thumb.value = event.pointerId
  start = event.clientX
}

function steer(event: PointerEvent): void {
  if (event.pointerId !== thumb.value) return
  const share = Math.max(-1, Math.min(1, (event.clientX - start) / REACH))
  // Gentle around the middle, so small corrections are easy.
  change({ steer: Math.sign(share) * Math.abs(share) ** 1.5 })
}

function letGo(): void {
  thumb.value = null
  change({ steer: 0 })
}

function press(event: PointerEvent, pedal: 'throttle' | 'brake'): void {
  ;(event.currentTarget as Element).setPointerCapture(event.pointerId)
  change({ [pedal]: 1 })
}
</script>

<template>
  <div class="pointer-events-none flex items-end justify-between select-none" dir="ltr">
    <div
      class="pointer-events-auto relative flex h-24 w-44 touch-none items-center justify-between rounded-full bg-ink/45 px-4 text-2xl text-paper/80"
      role="slider"
      :aria-label="t('steer')"
      aria-valuemin="-100"
      aria-valuemax="100"
      :aria-valuenow="Math.round(hands.steer * 100)"
      data-testid="steer"
      @pointerdown="grab"
      @pointermove="steer"
      @pointerup="letGo"
      @pointercancel="letGo"
      @contextmenu.prevent
    >
      <span aria-hidden="true">‹</span>
      <span
        class="absolute inset-y-3 left-1/2 w-18 -translate-x-1/2 rounded-full bg-paper/85 shadow"
        :style="{ marginLeft: `${hands.steer * 40}px` }"
      />
      <span aria-hidden="true">›</span>
    </div>
    <div class="flex items-end gap-3">
      <button
        class="pointer-events-auto size-18 touch-none rounded-full text-sm font-semibold text-paper shadow"
        :class="hands.brake ? 'bg-[#b8452f]' : 'bg-ink/55'"
        @pointerdown="press($event, 'brake')"
        @pointerup="change({ brake: 0 })"
        @pointercancel="change({ brake: 0 })"
        @contextmenu.prevent
      >
        {{ t('brake') }}
      </button>
      <button
        class="pointer-events-auto size-24 touch-none rounded-full text-sm font-semibold text-paper shadow"
        :class="hands.throttle ? 'bg-tile' : 'bg-ink/55'"
        data-testid="throttle"
        @pointerdown="press($event, 'throttle')"
        @pointerup="change({ throttle: 0 })"
        @pointercancel="change({ throttle: 0 })"
        @contextmenu.prevent
      >
        {{ t('throttle') }}
      </button>
    </div>
  </div>
</template>
