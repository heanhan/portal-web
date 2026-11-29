<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ArrowLeft, Compass } from 'lucide-vue-next'
const router = useRouter()
</script>

<template>
  <main class="not-found-page">
    <div class="not-found-visual"><Compass :size="50" /><span>404</span></div>
    <h1>页面走丢了</h1>
    <p>您访问的页面不存在，或已经被移动到其他位置。</p>
    <el-button type="primary" size="large" @click="router.replace('/dashboard')"><ArrowLeft :size="17" />返回工作台</el-button>
  </main>
</template>
