<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<template>
  <!-- A click must not take the focus: the next press on Space has to brake and not press the button again. -->
  <button
    class="flex size-11 items-center justify-center rounded-xl bg-paper text-tile shadow-lg hover:bg-land"
    :aria-label="label"
    :title="label"
    @mousedown.prevent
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
