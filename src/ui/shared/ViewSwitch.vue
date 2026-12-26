<script setup lang="ts">
import { useI18n } from 'vue-i18n'

defineProps<{ to: 'map' | 'city' }>()
const { t } = useI18n()
</script>

<template>
  <button
    class="flex size-11 items-center justify-center rounded-xl bg-paper text-tile shadow-lg hover:bg-land"
    :aria-label="t(to === 'map' ? 'showMap' : 'showCity')"
    :title="t(to === 'map' ? 'showMap' : 'showCity')"
  >
    <svg
      viewBox="0 0 24 24"
      class="size-6"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path
        v-if="to === 'map'"
        d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20zM9 4v13.5M15 6.5V20"
      />
      <path v-else d="M4 20V9l5-3 5 3v11M14 20V12l3-2 3 2v8M2.5 20h19M7.5 12h3M7.5 15.5h3" />
    </svg>
  </button>
</template>
