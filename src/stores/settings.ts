import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Language } from '@/shared/streets.ts'

const STORAGE_KEY = 'baghdad.language'
const SOUND_KEY = 'baghdad.sound'
const STATION_KEY = 'baghdad.station'
const VOLUME_KEY = 'baghdad.volume'
const RADIO_VOLUME_KEY = 'baghdad.radio-volume'

function firstLanguage(): Language {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'ar' || saved === 'en') return saved
  return navigator.language.startsWith('en') ? 'en' : 'ar'
}

/** Null for somebody who never changed it, and for anything that isn't a volume. */
function savedVolume(key: string): number | null {
  const saved = Number.parseFloat(localStorage.getItem(key) ?? '')
  return saved >= 0 && saved <= 1 ? saved : null
}

export const useSettings = defineStore('settings', () => {
  const language = ref<Language>(firstLanguage())
  const names = ref(true)
  const sound = ref(localStorage.getItem(SOUND_KEY) !== 'off')
  watch(sound, (on) => localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'))
  /** Of the motorcycle and the street. */
  const volume = ref(savedVolume(VOLUME_KEY) ?? 1)
  watch(volume, (share) => localStorage.setItem(VOLUME_KEY, String(share)))
  /** The radio station that was heard last. */
  const station = ref(localStorage.getItem(STATION_KEY))
  watch(station, (id) => id && localStorage.setItem(STATION_KEY, id))
  const radioVolume = ref(savedVolume(RADIO_VOLUME_KEY))
  watch(radioVolume, (share) => localStorage.setItem(RADIO_VOLUME_KEY, String(share)))

  watch(
    language,
    (value) => {
      localStorage.setItem(STORAGE_KEY, value)
      document.documentElement.lang = value
      document.documentElement.dir = value === 'ar' ? 'rtl' : 'ltr'
    },
    { immediate: true },
  )

  const switchLanguage = (): void => {
    language.value = language.value === 'ar' ? 'en' : 'ar'
  }
  return { language, names, sound, volume, station, radioVolume, switchLanguage }
})
