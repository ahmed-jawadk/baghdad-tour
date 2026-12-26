<script setup lang="ts">
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { formatName } from '@/shared/streets.ts'
import type { Municipality, StartingPlace } from '@/shared/world.ts'
import { useSettings } from '@/stores/settings.ts'

const props = defineProps<{
  places: readonly StartingPlace[]
  municipalities: readonly Municipality[]
  /** The flat map can hide its names. */
  nameSwitch?: boolean
}>()
const emit = defineEmits<{ go: [place: StartingPlace] }>()
const open = defineModel<boolean>('open', { required: true })

const { t } = useI18n()
const settings = useSettings()

const banks = computed(() =>
  (['rusafa', 'karkh'] as const).map((side) => {
    const ids = new Set(props.municipalities.filter((m) => m.side === side).map((m) => m.id))
    return { side, places: props.places.filter((p) => ids.has(p.municipality)) }
  }),
)
</script>

<template>
  <section
    class="pointer-events-auto flex min-h-0 w-fit max-w-[calc(100%-3.75rem)] flex-col rounded-2xl bg-paper shadow-lg sm:w-72"
  >
    <header class="flex items-center gap-2 p-2 ps-4">
      <div class="me-auto min-w-0">
        <h1 class="truncate text-lg/6 font-semibold">{{ t('title') }}</h1>
        <p v-if="open" class="truncate text-xs text-soft">{{ t('subtitle') }}</p>
      </div>
      <button
        class="h-11 rounded-lg px-3 text-sm font-medium text-tile hover:bg-land"
        :lang="settings.language === 'ar' ? 'en' : 'ar'"
        @click="settings.switchLanguage()"
      >
        {{ t('otherLanguage') }}
      </button>
      <button
        class="size-11 rounded-lg text-lg hover:bg-land"
        :aria-expanded="open"
        :aria-label="t(open ? 'closeMenu' : 'openMenu')"
        @click="open = !open"
      >
        <span aria-hidden="true">{{ open ? '×' : '☰' }}</span>
      </button>
    </header>

    <div v-if="open" class="min-h-0 overflow-y-auto border-t border-line p-4 pt-2 text-sm">
      <template v-for="bank in banks" :key="bank.side">
        <h2 class="mt-2 text-xs text-soft">{{ t(bank.side) }}</h2>
        <ul class="-mx-2 grid grid-cols-2">
          <li v-for="place in bank.places" :key="place.id">
            <button
              class="min-h-10 w-full rounded-lg px-2 text-start hover:bg-land"
              :class="{ 'font-semibold text-tile': place.default }"
              @click="emit('go', place)"
            >
              {{ formatName(place, settings.language) }}
            </button>
          </li>
        </ul>
      </template>
      <label
        v-if="nameSwitch"
        class="mt-3 flex min-h-11 cursor-pointer items-center gap-2.5 border-t border-line pt-2"
      >
        <input v-model="settings.names" type="checkbox" class="size-4 accent-tile" />
        {{ t('names') }}
      </label>
    </div>
  </section>
</template>
