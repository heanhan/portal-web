<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { History, LayoutGrid, RefreshCw, Search, Star } from 'lucide-vue-next'
import PageHeader from '../components/PageHeader.vue'
import StatePanel from '../components/StatePanel.vue'
import AppCard from '../components/AppCard.vue'
import { appsApi } from '../api/apps'
import { useAppActions } from '../composables/useApps'
import type { PortalApp } from '../types'

const router = useRouter()
const { favoriteBusyId, launchBusyId, toggleFavorite, launchApp } = useAppActions()
const apps = ref<PortalApp[]>([])
const categories = ref<string[]>([])
const searchInput = ref('')
const keyword = ref('')
const category = ref('')
const loading = ref(true)
const loadError = ref('')

const categoriesTitle = computed(() => categories.value.length ? `${categories.value.length} 个应用分类` : '发现应用')

async function loadData(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    const result = await appsApi.list({ keyword: keyword.value, category: category.value })
    apps.value = result
    const names = result.map((item) => item.category).filter(Boolean)
    categories.value = Array.from(new Set([...categories.value, ...names])).sort((a, b) => a.localeCompare(b, 'zh-CN'))
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '应用加载失败'
  } finally {
    loading.value = false
  }
}

function search(): void {
  keyword.value = searchInput.value.trim()
  void loadData()
}

function reset(): void {
  searchInput.value = ''
  keyword.value = ''
  category.value = ''
  void loadData()
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <PageHeader title="应用中心" description="统一应用入口，快速访问您的工作系统">
      <template #actions>
        <el-button @click="router.push('/favorites')"><Star :size="15" />我的收藏</el-button>
        <el-button @click="router.push('/recents')"><History :size="15" />最近访问</el-button>
      </template>
    </PageHeader>

    <section class="filter-bar app-filter-bar">
      <el-input v-model="searchInput" class="search-input" clearable placeholder="搜索应用名称或说明" :prefix-icon="Search" @keyup.enter="search" @clear="search" />
      <el-select v-model="category" class="category-select" placeholder="全部分类" clearable @change="loadData">
        <el-option v-for="item in categories" :key="item" :label="item" :value="item" />
      </el-select>
      <el-button type="primary" @click="search"><Search :size="15" />搜索</el-button>
      <el-button @click="reset">重置</el-button>
      <span class="filter-result">{{ categoriesTitle }}</span>
    </section>

    <StatePanel :loading="loading" :error="loadError" :empty="!apps.length" empty-title="没有找到匹配的应用" empty-description="尝试更换关键词或选择其他分类" @retry="loadData">
      <template #empty-action><el-button type="primary" @click="reset">查看全部应用</el-button></template>
      <div class="list-summary"><LayoutGrid :size="16" /><span>共 {{ apps.length }} 个应用</span><el-button text :loading="loading" @click="loadData"><RefreshCw :size="14" />刷新</el-button></div>
      <section class="app-grid">
        <AppCard v-for="app in apps" :key="app.id" :app="app" :favorite-busy="favoriteBusyId === app.id" :launch-busy="launchBusyId === app.id" @favorite="toggleFavorite" @launch="launchApp" />
      </section>
    </StatePanel>
  </div>
</template>
