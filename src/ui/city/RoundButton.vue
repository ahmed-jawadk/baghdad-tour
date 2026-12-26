<script setup lang="ts">
defineProps<{ label: string; pressed?: boolean }>()
</script>

<template>
  <button
    class="flex size-11 items-center justify-center rounded-xl bg-paper text-tile shadow-lg hover:bg-land"
    :aria-label="label"
    :title="label"
    :aria-pressed="pressed"
  >
    <svg
      viewBox="0 0 24 24"
      class="size-6"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <slot />
    </svg>
  </button>
</template>
