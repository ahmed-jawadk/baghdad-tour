<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps<{ speed: number }>()
const { t } = useI18n()
const rounded = computed(() => Math.round(props.speed))
</script>

<template>
  <p
    class="flex w-28 flex-col items-center rounded-2xl bg-ink/70 px-4 pt-2 pb-2.5 text-paper shadow-lg"
    data-testid="speed"
  >
    <span class="text-4xl leading-none font-semibold tabular-nums">{{ rounded }}</span>
    <span class="mt-1 text-xs opacity-80">{{ t('speedUnit') }}</span>
  </p>
</template>
