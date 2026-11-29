<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bell, ChevronRight, Menu, ShieldCheck } from 'lucide-vue-next'
import { ElMessage, ElMessageBox } from 'element-plus'
import PortalSidebar from '../components/PortalSidebar.vue'
import { useAuthStore } from '../stores/auth'
import { initials } from '../utils/appTheme'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const mobileOpen = ref(false)
const mainScroll = ref<HTMLElement>()
const displayName = auth.user?.nickname || auth.user?.username || '门户用户'

watch(() => route.fullPath, () => {
  mobileOpen.value = false
  mainScroll.value?.scrollTo({ top: 0 })
})

async function logout(): Promise<void> {
  try {
    await ElMessageBox.confirm('确定退出当前账号吗？', '退出登录', {
      confirmButtonText: '退出', cancelButtonText: '取消', type: 'warning'
    })
  } catch {
    return
  }
  await auth.logout()
  ElMessage.success('已安全退出')
  await router.replace('/login')
}

function navigate(path: string): void {
  if (route.path !== path) router.push(path)
}
</script>

<template>
  <div class="portal-shell">
    <aside class="desktop-sidebar"><PortalSidebar @logout="logout" /></aside>
    <el-drawer v-model="mobileOpen" direction="ltr" :size="280" :with-header="false" class="mobile-sidebar-drawer" @closed="mobileOpen = false">
      <PortalSidebar @close="mobileOpen = false" @logout="logout" />
    </el-drawer>

    <div class="app-main">
      <header class="topbar">
        <div class="topbar-left">
          <el-button class="mobile-menu-button" text aria-label="打开导航" @click="mobileOpen = true"><Menu :size="22" /></el-button>
          <div class="breadcrumb">
            <span>门户</span><ChevronRight :size="14" /><strong>{{ route.meta.title || '工作台' }}</strong>
          </div>
        </div>
        <div class="topbar-right">
          <span class="role-badge"><ShieldCheck :size="14" />{{ auth.isAdmin ? '管理员' : '员工门户' }}</span>
          <el-button text class="topbar-icon" aria-label="消息中心" @click="navigate('/messages')"><Bell :size="19" /></el-button>
          <button class="topbar-profile" @click="navigate('/profile')">
            <span class="avatar">{{ initials(displayName) }}</span>
            <span class="topbar-profile-name">{{ displayName }}</span>
          </button>
        </div>
      </header>
      <main ref="mainScroll" class="content-scroll">
        <RouterView :key="route.fullPath" />
        <footer class="portal-footer">门户 · 统一应用入口与协同工作台</footer>
      </main>
    </div>
  </div>
</template>
