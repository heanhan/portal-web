import { api } from './request'
import type { AuditLog, DashboardData, MonitorService, PageResult } from '../types'

export interface AuditQuery {
  page: number
  size: number
  module?: string
  action?: string
}

export const dashboardApi = {
  dashboard: () => api.get<DashboardData>('/dashboard'),
  auditPage: (params: AuditQuery) => api.get<PageResult<AuditLog>>('/audit/page', { params }),
  services: () => api.get<MonitorService[]>('/monitor/services'),
  metrics: () => api.get<DashboardData>('/monitor/metrics')
}
