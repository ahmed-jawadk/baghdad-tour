import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { Language } from '@/shared/streets.ts'

const STORAGE_KEY = 'baghdad.language'
const SOUND_KEY = 'baghdad.sound'

function firstLanguage(): Language {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved === 'ar' || saved === 'en') return saved
  return navigator.language.startsWith('en') ? 'en' : 'ar'
}

export const useSettings = defineStore('settings', () => {
  const language = ref<Language>(firstLanguage())
  const names = ref(true)
  const sound = ref(localStorage.getItem(SOUND_KEY) !== 'off')
  watch(sound, (on) => localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'))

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
  return { language, names, sound, switchLanguage }
})
