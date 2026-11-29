<script setup lang="ts">
import { computed } from 'vue'
import { ArrowUpRight, Star, UsersRound } from 'lucide-vue-next'
import PortalIcon from './PortalIcon.vue'
import { appTheme } from '../utils/appTheme'
import { formatDateTime, formatNumber, isEnabled } from '../utils/format'
import type { PortalApp } from '../types'

const props = withDefaults(defineProps<{
  app: PortalApp
  favoriteBusy?: boolean
  launchBusy?: boolean
  recent?: boolean
}>(), { favoriteBusy: false, launchBusy: false, recent: false })

defineEmits<{ favorite: [app: PortalApp]; launch: [app: PortalApp] }>()
const theme = computed(() => appTheme(props.app.appKey || props.app.appName))
</script>

<template>
  <article class="app-card" :class="{ 'app-card--disabled': !isEnabled(app.status) }">
    <div class="app-card-top">
      <div class="app-icon" :style="{ background: theme.background, color: theme.color }">
        <PortalIcon :name="app.icon" :size="27" />
      </div>
      <el-tag v-if="recent" size="small" effect="plain" type="info">最近访问</el-tag>
      <el-tag v-else-if="!isEnabled(app.status)" size="small" type="danger" effect="plain">已停用</el-tag>
    </div>
    <div class="app-card-body">
      <h3 :title="app.appName">{{ app.appName }}</h3>
      <p class="app-description" :title="app.description">{{ app.description || '暂无应用说明' }}</p>
      <div class="app-meta">
        <el-tag size="small" effect="plain">{{ app.category || '未分类' }}</el-tag>
        <span><UsersRound :size="13" />{{ formatNumber(app.visitCount) }} 次访问</span>
      </div>
      <p v-if="recent && app.lastVisitTime" class="last-visit">上次访问 {{ formatDateTime(app.lastVisitTime) }}</p>
    </div>
    <div class="app-card-actions">
      <el-button
        :type="app.favorited ? 'warning' : 'default'"
        :loading="favoriteBusy"
        :disabled="launchBusy"
        :aria-label="app.favorited ? '取消收藏' : '收藏应用'"
        @click="$emit('favorite', app)"
      >
        <Star :size="15" :fill="app.favorited ? 'currentColor' : 'none'" />
        <span>{{ app.favorited ? '已收藏' : '收藏' }}</span>
      </el-button>
      <el-button type="primary" :loading="launchBusy" :disabled="!isEnabled(app.status)" @click="$emit('launch', app)">
        进入应用 <ArrowUpRight :size="15" />
      </el-button>
    </div>
  </article>
</template>
