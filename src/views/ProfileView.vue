<script setup lang="ts">
import { computed } from 'vue'
import { Check, KeyRound, LayoutPanelTop, Mail, Monitor, Moon, Phone, RotateCcw, ShieldCheck, Sun, UserRound } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import PageHeader from '../components/PageHeader.vue'
import { useAuthStore } from '../stores/auth'
import { usePreferencesStore } from '../stores/preferences'
import { initials } from '../utils/appTheme'

const auth = useAuthStore()
const preferences = usePreferencesStore()
const displayName = computed(() => auth.user?.nickname || auth.user?.username || '门户用户')
const roleLabels = computed(() => (auth.user?.roles || []).map((role) => role.replace(/^ROLE_/, '')))
</script>

<template>
  <div class="page-container profile-page">
    <PageHeader title="个人中心" description="查看统一认证资料、角色权限与个人显示偏好" />
    <div class="profile-grid">
      <aside class="panel profile-card">
        <div class="profile-cover" />
        <el-avatar :size="82" class="profile-avatar" :src="auth.user?.avatar">{{ initials(displayName) }}</el-avatar>
        <h2>{{ displayName }}</h2><p class="profile-username">@{{ auth.user?.username }}</p>
        <div class="profile-role-tags"><el-tag v-for="role in roleLabels" :key="role" type="primary" effect="light">{{ role }}</el-tag></div>
        <div class="profile-security"><ShieldCheck :size="16" /><span>已通过统一身份认证</span></div>
      </aside>

      <section class="panel profile-info-panel">
        <div class="panel-heading"><div><h2>基本资料</h2><p>以下信息来源于 OAuth 统一认证服务</p></div><UserRound :size="20" /></div>
        <div class="profile-info-grid">
          <div><span>用户 ID</span><strong>{{ auth.user?.userId }}</strong></div>
          <div><span>用户名</span><strong>{{ auth.user?.username }}</strong></div>
          <div><span>昵称</span><strong>{{ auth.user?.nickname || '—' }}</strong></div>
          <div><span><Mail :size="14" />邮箱</span><strong>{{ auth.user?.email || '未设置' }}</strong></div>
          <div><span><Phone :size="14" />手机号</span><strong>{{ auth.user?.phone || '未设置' }}</strong></div>
        </div>
        <div class="permission-section">
          <h3><KeyRound :size="17" />角色与权限</h3>
          <div class="role-tags"><el-tag v-for="role in roleLabels" :key="role" type="primary" effect="plain">{{ role }}</el-tag><span v-if="!roleLabels.length" class="muted-text">暂无角色信息</span></div>
          <div class="permission-tags"><el-tag v-for="permission in auth.user?.permissions || []" :key="permission" effect="plain">{{ permission }}</el-tag><span v-if="!auth.user?.permissions.length" class="muted-text">暂无额外权限</span></div>
        </div>
        <p class="profile-info-note"><ShieldCheck :size="14" />资料由认证中心统一管理，门户不提供未经授权的资料修改。</p>
      </section>
    </div>

    <section class="panel preference-panel">
      <div class="panel-heading"><div><h2>显示偏好</h2><p>偏好仅保存在当前浏览器，不会修改后端资料</p></div><Monitor :size="20" /></div>
      <div class="preference-content">
        <div class="preference-setting">
          <div><h3>界面主题</h3><p>选择适合当前环境的显示方式</p></div>
          <div class="theme-options">
            <button :class="{ active: preferences.preferences.theme === 'light' }" @click="preferences.setTheme('light')"><span class="theme-preview theme-preview--light"><Sun :size="23" /></span><strong>浅色模式</strong><Check v-if="preferences.preferences.theme === 'light'" :size="16" /></button>
            <button :class="{ active: preferences.preferences.theme === 'dark' }" @click="preferences.setTheme('dark')"><span class="theme-preview theme-preview--dark"><Moon :size="23" /></span><strong>深色模式</strong><Check v-if="preferences.preferences.theme === 'dark'" :size="16" /></button>
          </div>
        </div>
        <div class="preference-setting preference-setting--row">
          <div><h3><LayoutPanelTop :size="17" />紧凑布局</h3><p>减少列表与卡片间距，在同屏展示更多内容</p></div>
          <el-switch v-model="preferences.preferences.compact" @change="preferences.setCompact(preferences.preferences.compact)" />
        </div>
      </div>
      <div class="preference-footer"><span>设置会自动应用并保存</span><el-button @click="preferences.reset(); ElMessage.success('已恢复默认偏好')"><RotateCcw :size="15" />恢复默认</el-button></div>
    </section>
  </div>
</template>
