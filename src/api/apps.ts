import { api } from './request'
import type { AppEditableFields, AppVisitResult, PageResult, PortalApp } from '../types'

export interface AppQuery {
  keyword?: string
  category?: string
}

export interface AdminAppQuery extends AppQuery {
  page: number
  size: number
  status?: number
}

export const appsApi = {
  list: (params: AppQuery = {}) => api.get<PortalApp[]>('/apps', { params }),
  detail: (id: number | string) => api.get<PortalApp>(`/apps/${id}`),
  adminPage: (params: AdminAppQuery) => api.get<PageResult<PortalApp>>('/apps/admin/page', { params }),
  create: (data: AppEditableFields) => api.post<PortalApp>('/apps', data),
  update: (id: number | string, data: AppEditableFields) => api.put<PortalApp>(`/apps/${id}`, data),
  remove: (id: number | string) => api.delete<void>(`/apps/${id}`),
  updateStatus: (id: number | string, status: number | string) => api.put<void>(`/apps/${id}/status`, { status }),
  favorite: (id: number | string) => api.post<void>(`/apps/${id}/favorite`),
  unfavorite: (id: number | string) => api.delete<void>(`/apps/${id}/favorite`),
  favorites: () => api.get<PortalApp[]>('/favorites'),
  recents: () => api.get<PortalApp[]>('/recents'),
  visit: (id: number | string) => api.post<AppVisitResult>(`/apps/${id}/visit`)
}
