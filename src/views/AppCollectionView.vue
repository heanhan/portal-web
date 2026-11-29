<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, History, RefreshCw, Star } from 'lucide-vue-next'
import PageHeader from '../components/PageHeader.vue'
import StatePanel from '../components/StatePanel.vue'
import AppCard from '../components/AppCard.vue'
import { appsApi } from '../api/apps'
import { useAppActions } from '../composables/useApps'
import type { PortalApp } from '../types'

const route = useRoute()
const router = useRouter()
const isRecents = computed(() => route.name === 'recents')
const { favoriteBusyId, launchBusyId, toggleFavorite, launchApp } = useAppActions()
const apps = ref<PortalApp[]>([])
const loading = ref(true)
const loadError = ref('')

async function loadData(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    apps.value = isRecents.value ? await appsApi.recents() : await appsApi.favorites()
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '列表加载失败'
  } finally {
    loading.value = false
  }
}

async function handleFavorite(app: PortalApp): Promise<void> {
  await toggleFavorite(app)
  if (!isRecents.value && !app.favorited) apps.value = apps.value.filter((item) => item.id !== app.id)
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <PageHeader :title="isRecents ? '最近访问' : '我的收藏'" :description="isRecents ? '回顾最近访问过的应用，继续未完成的工作' : '将常用应用放在这里，快速找到您的专属入口'">
      <template #actions>
        <el-button :loading="loading" @click="loadData"><RefreshCw :size="15" />刷新</el-button>
        <el-button type="primary" @click="router.push('/apps')">发现应用 <ArrowRight :size="15" /></el-button>
      </template>
    </PageHeader>
    <div class="collection-banner" :class="{ 'collection-banner--recent': isRecents }">
      <div class="collection-banner-icon"><History v-if="isRecents" :size="25" /><Star v-else :size="25" /></div>
      <div><h2>{{ isRecents ? '访问足迹' : '快捷收藏' }}</h2><p>{{ isRecents ? '应用访问记录会自动更新，便于您再次进入。' : '点击应用卡片上的星标即可添加或取消收藏。' }}</p></div>
      <strong>{{ apps.length }}<small> 个应用</small></strong>
    </div>
    <StatePanel :loading="loading" :error="loadError" :empty="!apps.length" :empty-title="isRecents ? '还没有访问记录' : '还没有收藏应用'" :empty-description="isRecents ? '从应用中心打开一个应用后会显示在这里' : '去应用中心收藏常用系统吧'" @retry="loadData">
      <template #empty-action><el-button type="primary" @click="router.push('/apps')">前往应用中心</el-button></template>
      <section class="app-grid">
        <AppCard v-for="app in apps" :key="app.id" :app="app" :recent="isRecents" :favorite-busy="favoriteBusyId === app.id" :launch-busy="launchBusyId === app.id" @favorite="handleFavorite" @launch="launchApp" />
      </section>
    </StatePanel>
  </div>
</template>
