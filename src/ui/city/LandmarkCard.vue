<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { LANDMARK_TEXTS } from '@/content/landmarks.ts'
import { formatName } from '@/shared/streets.ts'
import { useSettings } from '@/stores/settings.ts'

/** The famous place that you are close to, or null. */
const props = defineProps<{ landmark: string | null }>()
const { t } = useI18n()
const settings = useSettings()

const closed = ref<string | null>(null)
// Whoever closes a card doesn't want to see it again at once, but later it may come back.
watch(
  () => props.landmark,
  (id) => {
    if (id !== closed.value && id !== null) closed.value = null
  },
)

const card = computed(() => {
  const { landmark } = props
  const text = landmark && landmark !== closed.value ? LANDMARK_TEXTS[landmark] : undefined
  if (!text) return null
  const { language } = settings
  return {
    id: landmark,
    name: formatName(text.name, language),
    by: text.by && formatName(text.by, language),
    about: formatName(text.about, language),
  }
})
</script>

<template>
  <Transition
    enter-active-class="transition duration-300 ease-out motion-reduce:transition-none"
    enter-from-class="translate-y-2 opacity-0"
    leave-active-class="transition duration-200 ease-in motion-reduce:transition-none"
    leave-to-class="opacity-0"
    mode="out-in"
  >
    <aside
      v-if="card"
      :key="card.id ?? ''"
      class="pointer-events-auto flex w-full max-w-[calc(100%-3.75rem)] items-start gap-2 rounded-2xl bg-paper p-4 shadow-lg sm:w-80"
      data-testid="landmark"
      aria-live="polite"
    >
      <div class="me-auto min-w-0">
        <h2 class="text-lg font-semibold text-balance">{{ card.name }}</h2>
        <p v-if="card.by" class="mt-0.5 text-sm font-medium text-tile">{{ card.by }}</p>
        <p class="mt-1.5 text-sm leading-relaxed text-soft">{{ card.about }}</p>
      </div>
      <button
        class="-m-2 size-11 shrink-0 rounded-lg text-lg hover:bg-land"
        :aria-label="t('close')"
        @click="closed = card.id"
      >
        ×
      </button>
    </aside>
  </Transition>
</template>
