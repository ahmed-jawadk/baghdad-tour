<script setup lang="ts">
import { useI18n } from 'vue-i18n'

const emit = defineEmits<{ zoom: [steps: 1 | -1] }>()
const { t } = useI18n()
</script>

<template>
  <div class="flex flex-col overflow-hidden rounded-xl bg-paper shadow-lg">
    <button
      class="size-11 text-xl hover:bg-land"
      :aria-label="t('zoomIn')"
      @click="emit('zoom', 1)"
    >
      +
    </button>
    <button
      class="size-11 border-t border-line text-xl hover:bg-land"
      :aria-label="t('zoomOut')"
      @click="emit('zoom', -1)"
    >
      −
    </button>
  </div>
</template>
