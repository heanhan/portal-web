<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { Boxes, LogOut, Moon, ShieldCheck, Sun } from 'lucide-vue-next'
import { useAuthStore } from '../stores/auth'
import { usePreferencesStore } from '../stores/preferences'
import PortalIcon from './PortalIcon.vue'
import { initials } from '../utils/appTheme'

const emit = defineEmits<{ close: []; logout: [] }>()
const route = useRoute()
const auth = useAuthStore()
const preferences = usePreferencesStore()
const displayName = computed(() => auth.user?.nickname || auth.user?.username || '门户用户')
const roleLabel = computed(() => {
  if (auth.isAdmin) return '系统管理员'
  const role = auth.user?.roles?.[0]
  if (!role) return '门户用户'
  const normalized = role.replace(/^ROLE_/, '').toUpperCase()
  return normalized === 'USER' ? '普通用户' : role.replace(/^ROLE_/, '')
})
const menus = computed(() => [
  {
    title: '工作空间',
    items: [
      { name: 'dashboard', title: '工作台', icon: 'LayoutDashboard' },
      { name: 'apps', title: '应用中心', icon: 'LayoutGrid' },
      { name: 'messages', title: '消息中心', icon: 'Bell' },
      { name: 'todos', title: '我的待办', icon: 'ListTodo' },
      { name: 'favorites', title: '我的收藏', icon: 'Star' },
      { name: 'recents', title: '最近访问', icon: 'History' }
    ]
  },
  {
    title: '账户',
    items: [{ name: 'profile', title: '个人中心', icon: 'UserRound' }]
  },
  ...(auth.isAdmin ? [{
    title: '系统管理',
    items: [
      { name: 'admin-apps', title: '应用管理', icon: 'AppWindow' },
      { name: 'audit', title: '审计日志', icon: 'ScrollText' },
      { name: 'monitor', title: '监控运维', icon: 'Activity' }
    ]
  }] : [])
])

function closeOnMobile(): void {
  emit('close')
}
</script>

<template>
  <div class="portal-sidebar">
    <div class="brand">
      <div class="brand-mark"><Boxes :size="25" :stroke-width="1.8" /></div>
      <div><strong>门户</strong><span>Enterprise Portal</span></div>
    </div>

    <div class="sidebar-user">
      <div class="avatar avatar--sidebar">{{ initials(displayName) }}</div>
      <div class="sidebar-user-info">
        <strong :title="displayName">{{ displayName }}</strong>
        <span><ShieldCheck :size="12" />{{ roleLabel }}</span>
      </div>
      <button class="icon-button icon-button--sidebar" :aria-label="preferences.preferences.theme === 'dark' ? '切换浅色主题' : '切换深色主题'" @click="preferences.setTheme(preferences.preferences.theme === 'dark' ? 'light' : 'dark')">
        <Moon v-if="preferences.preferences.theme === 'light'" :size="17" />
        <Sun v-else :size="17" />
      </button>
    </div>

    <nav class="sidebar-nav" aria-label="主导航">
      <section v-for="group in menus" :key="group.title" class="nav-group">
        <p class="nav-group-title">{{ group.title }}</p>
        <RouterLink
          v-for="item in group.items"
          :key="item.name"
          :to="{ name: item.name }"
          class="nav-item"
          :class="{ active: route.name === item.name }"
          @click="closeOnMobile"
        >
          <PortalIcon :name="item.icon" :size="18" />
          <span>{{ item.title }}</span>
          <span v-if="route.name === item.name" class="nav-active-dot" />
        </RouterLink>
      </section>
    </nav>

    <div class="sidebar-footer">
      <div class="security-note"><ShieldCheck :size="16" /><span>安全访问 · 统一认证</span></div>
      <button class="logout-button" @click="emit('logout')"><LogOut :size="17" />退出登录</button>
    </div>
  </div>
</template>
