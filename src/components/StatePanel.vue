<script setup lang="ts">
defineProps<{
  loading?: boolean
  error?: string
  empty?: boolean
  emptyTitle?: string
  emptyDescription?: string
}>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div v-if="loading" class="state-panel loading-state" aria-label="正在加载">
    <el-skeleton :rows="4" animated />
  </div>
  <div v-else-if="error" class="state-panel">
    <el-result icon="warning" title="加载失败" :sub-title="error">
      <template #extra>
        <el-button type="primary" @click="$emit('retry')">重新加载</el-button>
      </template>
    </el-result>
  </div>
  <slot v-else-if="!empty" />
  <div v-else class="state-panel">
    <el-empty :description="emptyDescription || '暂无数据'">
      <slot name="empty-action" />
    </el-empty>
    <p v-if="emptyTitle" class="empty-title">{{ emptyTitle }}</p>
  </div>
</template>
