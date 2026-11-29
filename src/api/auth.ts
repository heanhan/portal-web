import { api } from './request'
import type { AuthUser, CaptchaVO, LoginPayload, TokenVO } from '../types'

export const authApi = {
  login: (data: LoginPayload) => api.post<TokenVO>('/auth/login', data, { skipAuthRefresh: true }),
  captcha: () => api.get<CaptchaVO>('/auth/captcha'),
  current: () => api.get<AuthUser>('/auth/current'),
  logout: () => api.post<void>('/auth/logout', undefined, { skipAuthRefresh: true })
}
