<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Activity, AppWindow, ArrowRight, Bell, CalendarDays, ChartLine, CircleCheck, Clock3, Eye, RefreshCw, UsersRound } from 'lucide-vue-next'
import PageHeader from '../components/PageHeader.vue'
import StatePanel from '../components/StatePanel.vue'
import TrendChart from '../components/TrendChart.vue'
import StatusTag from '../components/StatusTag.vue'
import AppCard from '../components/AppCard.vue'
import { dashboardApi } from '../api/dashboard'
import { appsApi } from '../api/apps'
import { announcementsApi } from '../api/announcements'
import { todosApi } from '../api/todos'
import { useAppActions } from '../composables/useApps'
import { formatDateTime, formatNumber, isHealthy } from '../utils/format'
import type { Announcement, DashboardData, PortalApp, PortalTodo } from '../types'

const router = useRouter()
const { favoriteBusyId, launchBusyId, toggleFavorite, launchApp } = useAppActions()
const dashboard = ref<DashboardData>()
const quickApps = ref<PortalApp[]>([])
const todos = ref<PortalTodo[]>([])
const announcements = ref<Announcement[]>([])
const loading = ref(true)
const loadError = ref('')
const today = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date())
const greeting = computed(() => {
  const hour = new Date().getHours()
  return hour < 6 ? '夜深了' : hour < 12 ? '早上好' : hour < 18 ? '下午好' : '晚上好'
})
const metrics = computed(() => [
  { label: '应用总数', value: dashboard.value?.appCount, icon: AppWindow, tone: 'blue', tip: '门户已接入应用' },
  { label: '今日访问量', value: dashboard.value?.todayPv, icon: Eye, tone: 'cyan', tip: '今日页面浏览次数' },
  { label: '今日访客数', value: dashboard.value?.todayUv, icon: UsersRound, tone: 'green', tip: '今日独立访问用户' },
  { label: '累计访问量', value: dashboard.value?.totalVisits, icon: ChartLine, tone: 'violet', tip: '应用访问累计次数' }
])
const maxVisits = computed(() => Math.max(...(dashboard.value?.topApps.map((item) => item.visits) || [0]), 1))

async function loadData(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    const [dashboardResult, appsResult, todosResult, announcementResult] = await Promise.all([
      dashboardApi.dashboard(), appsApi.list({ category: '' }), todosApi.list(false),
      announcementsApi.page({ page: 1, size: 5, unreadOnly: false })
    ])
    dashboard.value = dashboardResult
    quickApps.value = appsResult.filter((app) => app.visible).sort((a, b) => a.sort - b.sort).slice(0, 4)
    todos.value = todosResult.filter((todo) => !todo.completed).slice(0, 5)
    announcements.value = announcementResult.records.slice(0, 5)
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '工作台数据加载失败'
  } finally {
    loading.value = false
  }
}

function openAnnouncement(announcement: Announcement): void {
  router.push({ name: 'messages', query: { announcement: String(announcement.id) } })
}

function completeTodo(todo: PortalTodo): void {
  router.push({ name: 'todos', query: { focus: String(todo.id) } })
}

onMounted(loadData)
</script>

<template>
  <div class="page-container dashboard-page">
    <PageHeader title="工作台" :description="`${greeting}，${dashboard ? '这里是您今天的工作概览。' : '欢迎回到门户。'}`">
      <template #actions>
        <span class="date-chip"><CalendarDays :size="15" />{{ today }}</span>
        <el-button :loading="loading" @click="loadData"><RefreshCw :size="15" />刷新</el-button>
      </template>
    </PageHeader>

    <StatePanel :loading="loading" :error="loadError" @retry="loadData">
      <section class="metrics-grid">
        <article v-for="metric in metrics" :key="metric.label" class="metric-card" :class="`metric-card--${metric.tone}`">
          <div class="metric-icon"><component :is="metric.icon" :size="22" /></div>
          <div class="metric-content"><span>{{ metric.label }}</span><strong>{{ formatNumber(metric.value) }}</strong><small>{{ metric.tip }}</small></div>
        </article>
      </section>

      <section class="dashboard-grid">
        <article class="panel trend-panel">
          <div class="panel-heading"><div><h2>访问趋势</h2><p>最近 7 日应用访问数据</p></div><span class="soft-badge">近 7 日</span></div>
          <TrendChart :data="dashboard?.trend || []" />
        </article>
        <article class="panel health-panel">
          <div class="panel-heading"><div><h2>系统健康</h2><p>服务运行状态概览</p></div><Activity :size="19" /></div>
          <div class="health-summary">
            <strong>{{ dashboard?.healthCount ?? 0 }}</strong><span>项健康服务</span>
            <el-tag :type="!dashboard?.health.length ? 'info' : dashboard.health.every((item) => isHealthy(item.status)) ? 'success' : 'warning'" effect="light">
              {{ !dashboard?.health.length ? '暂无数据' : dashboard.health.every((item) => isHealthy(item.status)) ? '运行良好' : '需要关注' }}
            </el-tag>
          </div>
          <div class="health-list">
            <div v-for="item in dashboard?.health || []" :key="item.name" class="health-item">
              <span class="health-indicator" :class="{ online: isHealthy(item.status) }" />
              <div><strong>{{ item.name }}</strong><small :title="item.detail">{{ item.detail || '服务运行正常' }}</small></div>
              <StatusTag :value="item.status" healthy />
            </div>
            <el-empty v-if="!dashboard?.health.length" description="暂无健康数据" :image-size="60" />
          </div>
        </article>
      </section>

      <section class="dashboard-grid dashboard-grid--lower">
        <article class="panel ranking-panel">
          <div class="panel-heading"><div><h2>应用访问排行</h2><p>最受欢迎的应用入口</p></div><el-button text @click="router.push('/apps')">全部应用 <ArrowRight :size="14" /></el-button></div>
          <div v-if="dashboard?.topApps.length" class="ranking-list">
            <div v-for="(app, index) in dashboard.topApps.slice(0, 5)" :key="app.appId" class="ranking-item">
              <span class="rank-number" :class="{ top: index < 3 }">{{ index + 1 }}</span>
              <div class="ranking-info"><div><strong>{{ app.appName }}</strong><span>{{ formatNumber(app.visits) }} 次</span></div><div class="progress-track"><span :style="{ width: `${(app.visits / maxVisits) * 100}%` }" /></div></div>
            </div>
          </div>
          <el-empty v-else description="暂无访问排行" :image-size="70" />
        </article>
        <article class="panel pending-panel">
          <div class="panel-heading"><div><h2>待处理事项</h2><p>聚焦需要关注的信息</p></div></div>
          <div class="pending-counts">
            <button @click="router.push({ name: 'messages', query: { unreadOnly: 'true' } })"><Bell :size="18" /><span>未读公告</span><strong>{{ dashboard?.pendingAnnouncements ?? 0 }}</strong></button>
            <button @click="router.push('/todos')"><CircleCheck :size="18" /><span>进行中待办</span><strong>{{ dashboard?.pendingTodos ?? 0 }}</strong></button>
          </div>
          <div class="pending-list">
            <button v-for="todo in todos" :key="todo.id" class="pending-list-item" @click="completeTodo(todo)">
              <Clock3 :size="16" /><span>{{ todo.title }}</span><ArrowRight :size="14" />
            </button>
            <p v-if="!todos.length" class="muted-text">暂无进行中的待办</p>
          </div>
        </article>
      </section>

      <section class="quick-section">
        <div class="section-heading"><div><h2>快捷应用</h2><p>常用工作入口，一键直达</p></div><el-button text @click="router.push('/apps')">进入应用中心 <ArrowRight :size="14" /></el-button></div>
        <div v-if="quickApps.length" class="app-grid app-grid--dashboard">
          <AppCard v-for="app in quickApps" :key="app.id" :app="app" :favorite-busy="favoriteBusyId === app.id" :launch-busy="launchBusyId === app.id" @favorite="toggleFavorite" @launch="launchApp" />
        </div>
        <el-empty v-else description="暂无可访问应用" :image-size="80" />
      </section>

      <section class="panel announcement-preview">
        <div class="panel-heading"><div><h2>最新公告</h2><p>及时了解团队与系统动态</p></div><el-button text @click="router.push('/messages')">查看全部 <ArrowRight :size="14" /></el-button></div>
        <div v-if="announcements.length" class="announcement-preview-list">
          <button v-for="item in announcements" :key="item.id" class="announcement-preview-item" @click="openAnnouncement(item)">
            <span class="announcement-preview-icon"><Bell :size="16" /></span>
            <div><strong>{{ item.title }}<el-tag v-if="!item.read" type="danger" size="small" effect="plain">未读</el-tag></strong><small>{{ item.publisherName }} · {{ formatDateTime(item.publishTime) }}</small></div>
            <ArrowRight :size="15" />
          </button>
        </div>
        <el-empty v-else description="暂无公告" :image-size="65" />
      </section>
    </StatePanel>
  </div>
</template>
