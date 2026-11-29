export interface ApiEnvelope<T> {
  code: number | string
  message: string
  result: T
}

export interface PageResult<T> {
  records: T[]
  total: number
  current: number
  size: number
}

export interface TokenVO {
  accessToken: string
  refreshToken?: string
  tokenType: string
  accessExpiresIn: number
  refreshExpiresIn?: number
}

export interface LoginPayload {
  username: string
  password: string
  captchaKey?: string
  captchaCode?: string
}

export interface CaptchaVO {
  enabled: boolean
  captchaKey?: string
  captchaImage?: string
}

export interface AuthUser {
  userId: number | string
  username: string
  nickname: string
  avatar?: string
  email?: string
  phone?: string
  roles: string[]
  permissions: string[]
}

export type StatusValue = number | string

export interface PortalApp {
  id: number | string
  appKey: string
  appCode: string
  appName: string
  description: string
  icon: string
  category: string
  url: string
  status: StatusValue
  sort: number
  visible: boolean
  ssoEnabled: boolean
  owner: string
  healthPath?: string
  createTime?: string
  updateTime?: string
  favorited?: boolean
  lastVisitTime?: string
  visitCount?: number
}

export interface AppEditableFields {
  appKey: string
  appCode: string
  appName: string
  description: string
  icon: string
  category: string
  url: string
  status: StatusValue
  sort: number
  visible: boolean
  ssoEnabled: boolean
  owner: string
  healthPath: string
}

export interface AppVisitResult {
  launchUrl: string
  ticket: string
  expiresIn: number
}

export interface Announcement {
  id: number | string
  title: string
  content: string
  type: string
  level: string
  status: StatusValue
  publisherName: string
  publishTime?: string
  expireTime?: string
  pinned: boolean
  read: boolean
}

export interface AnnouncementEditableFields {
  title: string
  content: string
  type: string
  level: string
  status: StatusValue
  pinned: boolean
  expireTime?: string
}

export interface PortalMessage {
  id: number | string
  title: string
  content: string
  type: string
  time: string
  read: boolean
  link?: string
}

export interface MessageSummary {
  unreadAnnouncements: number
  unreadTodos: number
  items: PortalMessage[]
}

export interface PortalTodo {
  id: number | string
  title: string
  description: string
  priority: StatusValue
  dueDate?: string
  completed: boolean
  completedTime?: string | null
  createTime?: string
  updateTime?: string
}

export interface TodoEditableFields {
  title: string
  description: string
  priority: StatusValue
  dueDate?: string
}

export interface DashboardTrend {
  date: string
  pv: number
  uv: number
}

export interface TopApp {
  appId: number | string
  appName: string
  visits: number
}

export interface HealthItem {
  name: string
  status: StatusValue
  detail: string
}

export interface DashboardData {
  appCount: number
  todayPv: number
  todayUv: number
  totalVisits: number
  pendingAnnouncements: number
  pendingTodos: number
  healthCount: number
  trend: DashboardTrend[]
  topApps: TopApp[]
  health: HealthItem[]
}

export interface AuditLog {
  id: number | string
  username: string
  module: string
  action: string
  description: string
  method: string
  uri: string
  status: StatusValue
  durationMs: number
  ip: string
  createTime: string
}

export interface MonitorService {
  name: string
  type: string
  status: StatusValue
  detail: string
  responseTime: number
}
