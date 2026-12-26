<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import type { Selection } from '@/engine/map/map-view.ts'
import { formatName } from '@/shared/streets.ts'
import { useSettings } from '@/stores/settings.ts'

const props = defineProps<{ selection: Selection }>()
const emit = defineEmits<{ close: [] }>()
const { t } = useI18n()
const settings = useSettings()

const title = computed(() => {
  const { road, building, location } = props.selection
  const name = road?.name ?? building?.name
  if (name) return formatName(name, settings.language)
  if (road) return t('unnamedStreet')
  if (building) return t('building')
  return location.area ? formatName(location.area, settings.language) : t('outside')
})

const where = computed(() => {
  const { area, municipality } = props.selection.location
  return [
    area && formatName(area, settings.language),
    municipality && t('municipality', { name: formatName(municipality, settings.language) }),
  ].filter((text) => text)
})
</script>

<template>
  <aside
    class="pointer-events-auto flex w-full items-start gap-2 rounded-2xl bg-paper p-4 shadow-lg sm:w-72"
    data-testid="selection"
  >
    <div class="me-auto min-w-0">
      <h2 class="text-base font-semibold">{{ title }}</h2>
      <p class="mt-0.5 text-sm text-soft">{{ where.join(' · ') }}</p>
    </div>
    <button
      class="-m-2 size-11 shrink-0 rounded-lg text-lg hover:bg-land"
      :aria-label="t('close')"
      @click="emit('close')"
    >
      ×
    </button>
  </aside>
</template>
