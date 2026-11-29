import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { authApi } from '../api/auth'
import { clearSession, refreshAccessToken, tokenMemory } from '../api/request'
import type { AuthUser, LoginPayload } from '../types'

let initialization: Promise<boolean> | null = null

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const initialized = ref(false)
  const isAdmin = computed(() => user.value?.roles.some((role) => role.toUpperCase() === 'ADMIN') ?? false)

  async function loadProfile(): Promise<AuthUser> {
    user.value = await authApi.current()
    return user.value
  }

  async function initialize(): Promise<boolean> {
    if (initialized.value) return true
    if (initialization) return initialization
    initialization = (async () => {
      try {
        if (!tokenMemory.get()) await refreshAccessToken()
        await loadProfile()
        return true
      } catch {
        clearSession()
        user.value = null
        return false
      } finally {
        initialized.value = true
        initialization = null
      }
    })()
    return initialization
  }

  async function login(payload: LoginPayload): Promise<void> {
    const token = await authApi.login(payload)
    if (!token?.accessToken) throw new Error('登录响应缺少访问令牌')
    tokenMemory.set(token.accessToken)
    initialized.value = true
    try {
      await loadProfile()
    } catch (error) {
      clearSession()
      user.value = null
      throw error
    }
  }

  async function logout(): Promise<void> {
    try {
      await authApi.logout()
    } catch {
      // 即使后端退出失败，也始终清理当前内存会话。
    } finally {
      clearSession()
      user.value = null
      initialized.value = true
      initialization = null
    }
  }

  return { user, initialized, isAdmin, initialize, login, logout, loadProfile }
})
