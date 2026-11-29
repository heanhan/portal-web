<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Activity, ChartLine, Database, Gauge, Network, RefreshCw, Server, ShieldCheck, Timer, UsersRound, Eye } from 'lucide-vue-next'
import PageHeader from '../components/PageHeader.vue'
import StatePanel from '../components/StatePanel.vue'
import StatusTag from '../components/StatusTag.vue'
import TrendChart from '../components/TrendChart.vue'
import { dashboardApi } from '../api/dashboard'
import { formatDateTime, formatNumber, isHealthy } from '../utils/format'
import type { DashboardData, MonitorService } from '../types'

const services = ref<MonitorService[]>([])
const metrics = ref<DashboardData>()
const loading = ref(true)
const loadError = ref('')
const autoRefresh = ref(true)
const lastUpdated = ref<Date>()
let refreshTimer: number | undefined
let requesting = false
const healthyCount = computed(() => services.value.filter((item) => isHealthy(item.status)).length)
const lastUpdatedText = computed(() => lastUpdated.value ? formatDateTime(lastUpdated.value.toISOString()) : '尚未更新')
const metricCards = computed(() => [
  { label: '今日访问量', value: metrics.value?.todayPv, icon: Eye, tone: 'blue' },
  { label: '今日访客数', value: metrics.value?.todayUv, icon: UsersRound, tone: 'green' },
  { label: '累计访问量', value: metrics.value?.totalVisits, icon: ChartLine, tone: 'violet' },
  { label: '健康服务数', value: metrics.value?.healthCount, icon: Activity, tone: 'cyan' }
])

function serviceMeta(name: string): { icon: typeof Database; label: string } {
  const text = name.toLowerCase()
  if (text.includes('mysql') || text.includes('database')) return { icon: Database, label: '数据库' }
  if (text.includes('redis') || text.includes('cache')) return { icon: Server, label: '缓存服务' }
  if (text.includes('oauth') || text.includes('auth')) return { icon: ShieldCheck, label: '认证服务' }
  if (text.includes('gateway') || text.includes('网关')) return { icon: Network, label: 'API 网关' }
  return { icon: Gauge, label: '应用服务' }
}

const sortedServices = computed(() => [...services.value].sort((a, b) => {
  const order = ['mysql', 'redis', 'oauth', 'gateway', '网关']
  const rank = (name: string) => {
    const index = order.findIndex((key) => name.toLowerCase().includes(key))
    return index < 0 ? 99 : index
  }
  return rank(a.name) - rank(b.name)
}))

async function loadData(silent = false): Promise<void> {
  if (requesting) return
  requesting = true
  if (!silent) {
    loading.value = true
    loadError.value = ''
  }
  try {
    const [serviceResult, metricsResult] = await Promise.all([dashboardApi.services(), dashboardApi.metrics()])
    services.value = serviceResult
    metrics.value = metricsResult
    lastUpdated.value = new Date()
  } catch (error) {
    if (!silent) loadError.value = error instanceof Error ? error.message : '监控数据加载失败'
  } finally {
    requesting = false
    if (!silent) loading.value = false
  }
}

function configureAutoRefresh(): void {
  if (refreshTimer !== undefined) window.clearInterval(refreshTimer)
  refreshTimer = undefined
  if (!autoRefresh.value) return
  refreshTimer = window.setInterval(() => {
    if (document.visibilityState === 'visible') void loadData(true)
  }, 30000)
}

onMounted(() => {
  void loadData()
  configureAutoRefresh()
})

onBeforeUnmount(() => {
  if (refreshTimer !== undefined) window.clearInterval(refreshTimer)
})
</script>

<template>
  <div class="page-container">
    <PageHeader title="监控运维" description="掌握服务健康状态与系统访问指标">
      <template #actions>
        <span class="date-chip">更新于 {{ lastUpdatedText }}</span>
        <el-switch v-model="autoRefresh" active-text="自动刷新" inline-prompt @change="configureAutoRefresh" />
        <el-button type="primary" :loading="loading" @click="loadData()"><RefreshCw :size="15" />刷新监控</el-button>
      </template>
    </PageHeader>
    <StatePanel :loading="loading" :error="loadError" @retry="loadData()">
      <section class="metrics-grid">
        <article v-for="item in metricCards" :key="item.label" class="metric-card" :class="`metric-card--${item.tone}`">
          <div class="metric-icon"><component :is="item.icon" :size="22" /></div>
          <div class="metric-content"><span>{{ item.label }}</span><strong>{{ formatNumber(item.value) }}</strong><small>{{ autoRefresh ? '每 30 秒自动刷新' : '手动监控指标' }}</small></div>
        </article>
      </section>

      <section class="monitor-section">
        <div class="section-heading"><div><h2>服务健康</h2><p>核心基础设施与网关连接状态</p></div><el-tag :type="healthyCount === services.length && services.length ? 'success' : 'warning'" effect="light">{{ healthyCount }}/{{ services.length }} 正常</el-tag></div>
        <div v-if="services.length" class="service-grid">
          <article v-for="service in sortedServices" :key="service.name" class="service-card" :class="{ warning: !isHealthy(service.status) }">
            <div class="service-card-top"><span class="service-icon"><component :is="serviceMeta(service.name).icon" :size="23" /></span><StatusTag :value="service.status" healthy /></div>
            <h3>{{ service.name }}</h3><p>{{ service.detail || '暂无服务详情' }}</p>
            <div class="service-card-footer"><span>{{ serviceMeta(service.name).label }} · {{ service.type }}</span><span><Timer :size="14" />{{ service.responseTime }} ms</span></div>
          </article>
        </div>
        <el-empty v-else description="服务端暂未上报健康状态" :image-size="80" />
      </section>

      <section class="monitor-grid">
        <article class="panel trend-panel">
          <div class="panel-heading"><div><h2>访问指标趋势</h2><p>最近 7 日 PV / UV 变化</p></div><ChartLine :size="19" /></div>
          <TrendChart :data="metrics?.trend || []" />
        </article>
        <article class="panel monitor-health-panel">
          <div class="panel-heading"><div><h2>健康检查明细</h2><p>服务检测结果</p></div></div>
          <div class="health-list">
            <div v-for="item in metrics?.health || []" :key="item.name" class="health-item">
              <span class="health-indicator" :class="{ online: isHealthy(item.status) }" />
              <div><strong>{{ item.name }}</strong><small>{{ item.detail || '暂无详情' }}</small></div>
              <StatusTag :value="item.status" healthy />
            </div>
            <el-empty v-if="!metrics?.health.length" description="暂无检查明细" :image-size="60" />
          </div>
        </article>
      </section>
    </StatePanel>
  </div>
</template>
