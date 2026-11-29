<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowRight, Boxes, CheckCircle2, Eye, EyeOff, LayoutGrid, LockKeyhole, RefreshCw, ShieldCheck, UserRound } from 'lucide-vue-next'
import { ElMessage } from 'element-plus'
import { authApi } from '../api/auth'
import { useAuthStore } from '../stores/auth'
import type { CaptchaVO } from '../types'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()
const form = reactive({ username: '', password: '', captchaKey: '', captchaCode: '' })
const captcha = ref<CaptchaVO>()
const loading = ref(false)
const captchaLoading = ref(false)
const showPassword = ref(false)
const errorMessage = ref('')

async function loadCaptcha(): Promise<void> {
  captchaLoading.value = true
  try {
    captcha.value = await authApi.captcha()
    form.captchaKey = captcha.value.enabled ? captcha.value.captchaKey ?? '' : ''
    form.captchaCode = ''
  } catch {
    captcha.value = undefined
    form.captchaKey = ''
  } finally {
    captchaLoading.value = false
  }
}

async function login(): Promise<void> {
  if (loading.value) return
  errorMessage.value = ''
  if (!form.username.trim() || !form.password) {
    errorMessage.value = '请输入用户名和密码'
    return
  }
  if (captcha.value?.enabled && !form.captchaCode.trim()) {
    errorMessage.value = '请输入图形验证码'
    return
  }
  loading.value = true
  try {
    await auth.login({
      username: form.username.trim(),
      password: form.password,
      ...(captcha.value?.enabled && form.captchaCode.trim() && form.captchaKey
        ? { captchaKey: form.captchaKey, captchaCode: form.captchaCode.trim() }
        : {})
    })
    ElMessage.success(`欢迎回来，${auth.user?.nickname || auth.user?.username}`)
    const redirect = route.query.redirect
    await router.replace(typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//') ? redirect : '/dashboard')
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '登录失败，请稍后重试'
    if (captcha.value?.enabled && form.captchaCode) await loadCaptcha()
  } finally {
    loading.value = false
    form.password = ''
  }
}

onMounted(loadCaptcha)
</script>

<template>
  <main class="login-page">
    <section class="login-brand">
      <div class="login-brand-grid" />
      <div class="login-brand-inner">
        <div class="login-logo"><Boxes :size="31" /><span>门户<small>ENTERPRISE PORTAL</small></span></div>
        <div class="login-brand-copy">
          <span class="brand-eyebrow"><span /> 一站式数字工作空间</span>
          <h1>连接应用与团队，<br />让工作简单发生。</h1>
          <p>统一入口承载日常协作，让应用、消息、待办与运维信息触手可及。</p>
        </div>
        <div class="login-features">
          <div><LayoutGrid :size="21" /><span><strong>统一应用</strong><small>常用系统快速直达</small></span></div>
          <div><CheckCircle2 :size="21" /><span><strong>高效协同</strong><small>消息待办集中处理</small></span></div>
          <div><ShieldCheck :size="21" /><span><strong>安全可信</strong><small>统一认证与权限控制</small></span></div>
        </div>
        <p class="login-brand-footer">Enterprise efficiency, simplicity, and security.</p>
      </div>
    </section>

    <section class="login-panel">
      <div class="login-card">
        <div class="login-card-heading">
          <div class="login-mobile-logo"><Boxes :size="27" /></div>
          <h2>欢迎登录</h2>
          <p>使用您的门户账号继续访问</p>
        </div>
        <el-alert v-if="errorMessage" :title="errorMessage" type="error" :closable="false" show-icon class="login-error" />
        <el-form label-position="top" @submit.prevent="login">
          <el-form-item label="用户名">
            <el-input v-model="form.username" name="username" size="large" autocomplete="username" placeholder="请输入用户名" :disabled="loading">
              <template #prefix><UserRound :size="18" /></template>
            </el-input>
          </el-form-item>
          <el-form-item label="密码">
            <el-input v-model="form.password" name="password" size="large" :type="showPassword ? 'text' : 'password'" autocomplete="current-password" placeholder="请输入密码" :disabled="loading" @keyup.enter="login">
              <template #prefix><LockKeyhole :size="18" /></template>
              <template #suffix>
                <button class="password-toggle" type="button" :aria-label="showPassword ? '隐藏密码' : '显示密码'" @click="showPassword = !showPassword">
                  <EyeOff v-if="showPassword" :size="18" /><Eye v-else :size="18" />
                </button>
              </template>
            </el-input>
          </el-form-item>
          <el-form-item v-if="captcha?.enabled" label="图形验证码">
            <div class="captcha-row">
              <el-input v-model="form.captchaCode" size="large" maxlength="8" placeholder="请输入图形验证码" :disabled="loading" @keyup.enter="login" />
              <button type="button" class="captcha-image-button" :disabled="captchaLoading || loading" aria-label="验证码，点击更换" @click="loadCaptcha">
                <img v-if="captcha.captchaImage" :src="captcha.captchaImage" alt="图形验证码" />
                <span v-else>加载失败</span>
              </button>
              <el-button class="captcha-refresh-button" text :loading="captchaLoading" :disabled="loading" aria-label="换一张验证码" @click="loadCaptcha"><RefreshCw :size="17" /></el-button>
            </div>
          </el-form-item>
          <el-button class="login-submit" type="primary" size="large" native-type="submit" :loading="loading">登录门户 <ArrowRight :size="18" /></el-button>
        </el-form>
        <div class="login-tip"><ShieldCheck :size="14" />登录状态由服务端安全维护，密码不会保存在本地。</div>
      </div>
      <p class="login-copyright">© {{ new Date().getFullYear() }} 门户 · 安全访问</p>
    </section>
  </main>
</template>
