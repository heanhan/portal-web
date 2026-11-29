import { api } from './request'
import type { Announcement, AnnouncementEditableFields, MessageSummary, PageResult } from '../types'

export interface AnnouncementQuery {
  page: number
  size: number
  unreadOnly?: boolean
}

export interface AdminAnnouncementQuery {
  page: number
  size: number
  keyword?: string
  status?: number
}

export const announcementsApi = {
  page: (params: AnnouncementQuery) => api.get<PageResult<Announcement>>('/announcements', { params }),
  adminPage: (params: AdminAnnouncementQuery) => api.get<PageResult<Announcement>>('/announcements/admin/page', { params }),
  read: (id: number | string) => api.post<void>(`/announcements/${id}/read`),
  messages: () => api.get<MessageSummary>('/messages'),
  create: (data: AnnouncementEditableFields) => api.post<Announcement>('/announcements', data),
  update: (id: number | string, data: AnnouncementEditableFields) => api.put<Announcement>(`/announcements/${id}`, data),
  remove: (id: number | string) => api.delete<void>(`/announcements/${id}`),
  updateStatus: (id: number | string, status: number | string) => api.put<void>(`/announcements/${id}/status`, { status })
}
