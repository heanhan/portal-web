import { ref } from 'vue'
import { defineStore } from 'pinia'

export interface PortalPreferences {
  theme: 'light' | 'dark'
  compact: boolean
}

const STORAGE_KEY = 'portal-web-preferences'
const defaults: PortalPreferences = { theme: 'light', compact: false }

function readPreferences(): PortalPreferences {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') as Partial<PortalPreferences>
    return {
      theme: value.theme === 'dark' ? 'dark' : 'light',
      compact: typeof value.compact === 'boolean' ? value.compact : false
    }
  } catch {
    return { ...defaults }
  }
}

export function applyPreferences(preferences: PortalPreferences): void {
  document.documentElement.dataset.theme = preferences.theme
  document.documentElement.classList.toggle('is-compact', preferences.compact)
}

export const usePreferencesStore = defineStore('preferences', () => {
  const preferences = ref<PortalPreferences>(readPreferences())

  function save(): void {
    applyPreferences(preferences.value)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences.value))
    } catch {
      // 隐私模式下 localStorage 可能不可用，当前设置仍然生效。
    }
  }

  function setTheme(theme: 'light' | 'dark'): void {
    preferences.value.theme = theme
    save()
  }

  function setCompact(compact: boolean): void {
    preferences.value.compact = compact
    save()
  }

  function reset(): void {
    preferences.value = { ...defaults }
    save()
  }

  return { preferences, setTheme, setCompact, reset }
})
