import axios, { type AxiosRequestConfig, type AxiosResponse } from 'axios'
import type { ApiEnvelope, TokenVO } from '../types'

export class ApiError extends Error {
  code?: number | string
  config?: RequestConfig

  constructor(message: string, code?: number | string, config?: RequestConfig) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.config = config
  }
}

export interface RequestConfig extends AxiosRequestConfig {
  skipAuthRefresh?: boolean
  retried?: boolean
}

let accessToken: string | null = null

export const tokenMemory = {
  get: () => accessToken,
  set: (value: string | null) => { accessToken = value },
  clear: () => { accessToken = null }
}

const client = axios.create({
  baseURL: '/portal/api',
  timeout: 30000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
})

client.interceptors.request.use((config) => {
  const token = tokenMemory.get()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

const refreshClient = axios.create({
  baseURL: '/portal/api',
  timeout: 30000,
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' }
})

let refreshPromise: Promise<string> | null = null

export function clearSession(): void {
  refreshPromise = null
  tokenMemory.clear()
}

function goToLogin(): void {
  if (window.location.pathname !== '/login') {
    const current = `${window.location.pathname}${window.location.search}${window.location.hash}`
    const loginUrl = current === '/dashboard' ? '/login' : `/login?redirect=${encodeURIComponent(current)}`
    window.location.replace(loginUrl)
  }
}

export function refreshAccessToken(): Promise<string> {
  if (refreshPromise) return refreshPromise
  refreshPromise = refreshClient.post<TokenVO>('/auth/refresh')
    .then(({ data }) => {
      const body = data as TokenVO & Partial<ApiEnvelope<TokenVO>>
      if (!body.accessToken || (body.code !== undefined && ![200, '200', 0, '0'].includes(body.code))) {
        throw new ApiError(body.message || '刷新登录状态失败', body.code ?? 401)
      }
      tokenMemory.set(body.accessToken)
      refreshPromise = null
      return body.accessToken
    })
    .catch((error: unknown) => {
      refreshPromise = null
      const message = axios.isAxiosError(error)
        ? (error.response?.data as { message?: string } | undefined)?.message || httpErrorMessage(error.response?.status)
        : error instanceof Error ? error.message : '刷新登录状态失败'
      throw new ApiError(message || '登录已失效，请重新登录', 401)
    })
  return refreshPromise
}

async function handleUnauthorized<T>(config: RequestConfig): Promise<T> {
  if (config.skipAuthRefresh || config.retried || config.url === '/auth/refresh') {
    clearSession()
    goToLogin()
    throw new ApiError('登录已失效，请重新登录', 401, config)
  }
  let token: string
  try {
    token = await refreshAccessToken()
  } catch {
    clearSession()
    goToLogin()
    throw new ApiError('登录已失效，请重新登录', 401, config)
  }
  const retryConfig: RequestConfig = {
    ...config,
    retried: true,
    headers: { ...config.headers, Authorization: `Bearer ${token}` }
  }
  return request<T>(retryConfig)
}

function httpErrorMessage(status?: number): string {
  const messages: Record<number, string> = {
    400: '请求参数有误', 403: '没有权限执行此操作', 404: '请求的资源不存在',
    405: '请求方式不被支持', 408: '请求超时，请稍后重试', 429: '操作过于频繁，请稍后再试',
    500: '服务器内部错误，请稍后重试', 502: '网关服务异常，请稍后重试',
    503: '服务暂时不可用，请稍后重试', 504: '服务响应超时，请稍后重试'
  }
  return status ? messages[status] || `请求失败（${status}）` : '无法连接服务器，请检查网络或服务状态'
}

function normalizeError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string; code?: number | string } | undefined
    const message = data?.message || (error.code === 'ECONNABORTED' ? '请求超时，请稍后重试' : httpErrorMessage(error.response?.status))
    return new ApiError(message, data?.code ?? error.response?.status, error.config as RequestConfig)
  }
  return new ApiError(error instanceof Error ? error.message : '网络异常，请稍后重试')
}

export function request<T>(config: RequestConfig): Promise<T> {
  return client.request<ApiEnvelope<T>>(config).then((response: AxiosResponse<ApiEnvelope<T>>) => {
    const body = response.data
    const success = [200, '200', 0, '0'].includes(body?.code)
    if (body?.code === 401 || body?.code === '401') {
      if (config.skipAuthRefresh) throw new ApiError(body.message || '登录失败，请检查账号信息', body.code, config)
      return handleUnauthorized<T>(config)
    }
    if (!success) {
      throw new ApiError(body?.message || '请求失败，请稍后重试', body?.code, config)
    }
    return body.result
  }).catch((error: unknown) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      if ((error.config as RequestConfig | undefined)?.skipAuthRefresh) throw normalizeError(error)
      return handleUnauthorized<T>(error.config as RequestConfig)
    }
    throw normalizeError(error)
  })
}

export const api = {
  get: <T>(url: string, config: RequestConfig = {}) => request<T>({ ...config, url, method: 'GET' }),
  post: <T>(url: string, data?: unknown, config: RequestConfig = {}) => request<T>({ ...config, url, method: 'POST', data }),
  put: <T>(url: string, data?: unknown, config: RequestConfig = {}) => request<T>({ ...config, url, method: 'PUT', data }),
  delete: <T>(url: string, config: RequestConfig = {}) => request<T>({ ...config, url, method: 'DELETE' })
}
