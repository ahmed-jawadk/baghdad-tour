<script setup lang="ts">
/** A loudspeaker and a slider from 0 to 1. It takes its colours from what is around it. */
defineProps<{ label: string; volume: number }>()
const emit = defineEmits<{ change: [volume: number] }>()

function slide(event: Event): void {
  if (event.target instanceof HTMLInputElement) emit('change', event.target.valueAsNumber)
}
/** After dragging, Space has to brake again and the arrows have to steer. */
function letGo(event: PointerEvent): void {
  if (event.target instanceof HTMLElement) event.target.blur()
}
</script>

<template>
  <!-- Never mirrored, like the radio and the handlebar: louder is always on the right. -->
  <div class="flex items-center gap-2" dir="ltr">
    <svg
      viewBox="0 0 24 24"
      class="size-5 shrink-0"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" />
      <path v-if="volume > 0" d="M15.5 9a4.2 4.2 0 0 1 0 6" />
      <path v-if="volume > 0.5" d="M18 6.5a8 8 0 0 1 0 11" />
      <path v-if="volume === 0" d="m16 9.5 5 5m0-5-5 5" />
    </svg>
    <input
      type="range"
      min="0"
      max="1"
      step="0.05"
      class="h-full min-w-0 flex-1 cursor-pointer"
      :aria-label="label"
      :value="volume"
      @input="slide"
      @pointerup="letGo"
    />
  </div>
</template>
