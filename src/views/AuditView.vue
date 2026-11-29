<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RefreshCw, ScrollText, Search } from 'lucide-vue-next'
import PageHeader from '../components/PageHeader.vue'
import StatePanel from '../components/StatePanel.vue'
import { dashboardApi } from '../api/dashboard'
import { formatDateTime } from '../utils/format'
import type { AuditLog, PageResult } from '../types'

const records = ref<AuditLog[]>([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const moduleInput = ref('')
const actionInput = ref('')
const module = ref('')
const action = ref('')
const loading = ref(true)
const loadError = ref('')

async function loadData(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    const result: PageResult<AuditLog> = await dashboardApi.auditPage({ page: page.value, size: size.value, module: module.value, action: action.value })
    records.value = result.records
    total.value = result.total
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '审计日志加载失败'
  } finally {
    loading.value = false
  }
}

function search(): void {
  module.value = moduleInput.value.trim()
  action.value = actionInput.value.trim()
  page.value = 1
  void loadData()
}

function reset(): void {
  moduleInput.value = ''
  actionInput.value = ''
  module.value = ''
  action.value = ''
  page.value = 1
  void loadData()
}

function isSuccess(status: number | string): boolean {
  return ['200', '201', '204', 'SUCCESS', '1', 'TRUE'].includes(String(status).toUpperCase())
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <PageHeader title="审计日志" description="追踪关键操作，保障系统使用安全与可追溯">
      <template #actions><el-button :loading="loading" @click="loadData"><RefreshCw :size="15" />刷新</el-button></template>
    </PageHeader>
    <section class="filter-bar">
      <el-input v-model="moduleInput" class="search-input" clearable placeholder="按模块筛选，如 auth" :prefix-icon="Search" @keyup.enter="search" @clear="search" />
      <el-input v-model="actionInput" class="search-input" clearable placeholder="按操作筛选，如 login" :prefix-icon="Search" @keyup.enter="search" @clear="search" />
      <el-button type="primary" @click="search"><Search :size="15" />查询</el-button>
      <el-button @click="reset">重置</el-button>
      <span class="filter-result">共 {{ total }} 条记录</span>
    </section>
    <StatePanel :loading="loading" :error="loadError" :empty="!records.length" empty-description="暂无符合条件的审计记录" @retry="loadData">
      <section class="panel table-panel">
        <div class="table-scroll">
          <el-table :data="records" row-key="id" style="width: 100%">
            <el-table-column prop="createTime" label="操作时间" width="170"><template #default="{ row }">{{ formatDateTime(row.createTime) }}</template></el-table-column>
            <el-table-column prop="username" label="操作人" min-width="105" />
            <el-table-column prop="module" label="模块" min-width="90" />
            <el-table-column prop="action" label="操作" min-width="90" />
            <el-table-column prop="description" label="操作描述" min-width="200" show-overflow-tooltip />
            <el-table-column prop="method" label="方法" width="75" align="center" />
            <el-table-column prop="uri" label="请求地址" min-width="180" show-overflow-tooltip />
            <el-table-column label="结果" width="85" align="center"><template #default="{ row }"><el-tag :type="isSuccess(row.status) ? 'success' : 'danger'" size="small" effect="plain">{{ isSuccess(row.status) ? '成功' : '失败' }}</el-tag></template></el-table-column>
            <el-table-column prop="durationMs" label="耗时" width="85" align="right"><template #default="{ row }">{{ row.durationMs }} ms</template></el-table-column>
            <el-table-column prop="ip" label="IP 地址" min-width="125" />
          </el-table>
        </div>
        <div class="pagination-wrapper"><el-pagination v-model:current-page="page" v-model:page-size="size" :total="total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" background @current-change="loadData" @size-change="page = 1; loadData()" /></div>
      </section>
    </StatePanel>
    <div class="audit-note"><ScrollText :size="15" />审计记录由服务端统一采集，仅用于安全追踪与问题排查。</div>
  </div>
</template>
