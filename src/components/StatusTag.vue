<script setup lang="ts">
import { computed } from 'vue'
import { isEnabled, isHealthy } from '../utils/format'

const props = defineProps<{ value: number | string; healthy?: boolean }>()
const config = computed(() => {
  const ok = props.healthy ? isHealthy(props.value) : isEnabled(props.value)
  return { ok, label: props.healthy ? (ok ? '正常' : '异常') : (ok ? '已启用' : '已停用') }
})
</script>

<template>
  <el-tag :type="config.ok ? 'success' : 'danger'" effect="light" size="small">
    <span class="status-dot" :class="{ online: config.ok }" />{{ config.label }}
  </el-tag>
</template>
