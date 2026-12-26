<script setup lang="ts">
import { useI18n } from 'vue-i18n'

/** Where the camera looks, in radians clockwise from north. */
defineProps<{ heading: number }>()
const { t } = useI18n()
</script>

<template>
  <button
    class="flex size-11 items-center justify-center rounded-xl bg-paper shadow-lg hover:bg-land"
    :aria-label="t('faceNorth')"
    :title="t('faceNorth')"
  >
    <svg
      viewBox="0 0 24 24"
      class="size-7"
      :style="{ transform: `rotate(${-heading}rad)` }"
      aria-hidden="true"
    >
      <path d="M12 2.5 15.6 12H8.4z" fill="#b8452f" />
      <path d="M12 21.5 8.4 12h7.2z" fill="#b9ac96" />
    </svg>
  </button>
</template>
