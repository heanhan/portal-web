const dateTimeFormatter = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hour12: false,
  timeZone: 'Asia/Shanghai'
})

const dateFormatter = new Intl.DateTimeFormat('zh-CN', {
  month: '2-digit', day: '2-digit', timeZone: 'Asia/Shanghai'
})

function toDate(value?: string | null): Date | null {
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return new Date(`${value}T00:00:00+08:00`)
  const normalized = value.includes('T') ? value : value.replace(' ', 'T')
  const withZone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(normalized) ? normalized : `${normalized}+08:00`
  const date = new Date(withZone)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDateTime(value?: string | null): string {
  const date = toDate(value)
  return date ? dateTimeFormatter.format(date) : '—'
}

export function formatShortDate(value?: string | null): string {
  const date = toDate(value)
  return date ? dateFormatter.format(date) : '—'
}

export function formatNumber(value?: number | null): string {
  return new Intl.NumberFormat('zh-CN').format(value ?? 0)
}

export function truncateText(value: string, length = 90): string {
  return value.length > length ? `${value.slice(0, length)}…` : value
}

export function isEnabled(value: number | string): boolean {
  return ['1', 'ENABLED', 'ENABLE', 'ON', 'TRUE', '启用', '正常', 'UP'].includes(String(value).toUpperCase())
}

export function isHealthy(value: number | string): boolean {
  return ['1', 'UP', 'HEALTHY', 'HEALTH', 'ONLINE', 'NORMAL', 'SUCCESS', '正常', '健康'].includes(String(value).toUpperCase())
}

export function priorityLabel(value: number | string): string {
  const labels: Record<string, string> = {
    '1': '高', '2': '中', '3': '低',
    HIGH: '高', MEDIUM: '中', LOW: '低'
  }
  return labels[String(value).toUpperCase()] ?? '普通'
}

export function priorityType(value: number | string): 'danger' | 'warning' | 'info' {
  const label = priorityLabel(value)
  return label === '高' ? 'danger' : label === '中' ? 'warning' : 'info'
}

export function announcementTypeLabel(value: string): string {
  const labels: Record<string, string> = { NOTICE: '通知公告', NEWS: '资讯动态', SYSTEM: '系统消息', ACTIVITY: '活动资讯' }
  return labels[value.toUpperCase()] ?? value
}

export function levelLabel(value: string): string {
  const labels: Record<string, string> = {
    NORMAL: '普通', INFO: '普通', SUCCESS: '普通',
    IMPORTANT: '重要', WARNING: '重要',
    URGENT: '紧急', ERROR: '紧急'
  }
  return labels[value.toUpperCase()] ?? value
}

export function levelType(value: string): 'danger' | 'warning' | 'info' {
  const label = levelLabel(value)
  return label === '紧急' ? 'danger' : label === '重要' ? 'warning' : 'info'
}
