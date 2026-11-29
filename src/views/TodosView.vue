<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import { CalendarDays, Check, CheckCircle2, Circle, Clock3, Edit, ListTodo, Plus, RefreshCw, Search, Trash2 } from 'lucide-vue-next'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import PageHeader from '../components/PageHeader.vue'
import StatePanel from '../components/StatePanel.vue'
import { todosApi } from '../api/todos'
import { formatDateTime, priorityLabel, priorityType } from '../utils/format'
import type { PortalTodo, TodoEditableFields } from '../types'

const route = useRoute()
const todos = ref<PortalTodo[]>([])
const filter = ref<'all' | 'pending' | 'done'>('all')
const searchInput = ref('')
const loading = ref(true)
const loadError = ref('')
const operationBusyId = ref<number | string>()
const drawerVisible = ref(false)
const saving = ref(false)
const editingId = ref<number | string>()
const formRef = ref<FormInstance>()

function emptyForm(): TodoEditableFields {
  return { title: '', description: '', priority: 'MEDIUM', dueDate: undefined }
}
const form = reactive<TodoEditableFields>(emptyForm())
const rules: FormRules<TodoEditableFields> = {
  title: [{ required: true, message: '请输入待办标题', trigger: 'blur' }]
}
const filteredTodos = computed(() => {
  const text = searchInput.value.trim().toLowerCase()
  return todos.value.filter((item) => !text || `${item.title} ${item.description}`.toLowerCase().includes(text))
})
const pendingCount = computed(() => todos.value.filter((item) => !item.completed).length)
const doneCount = computed(() => todos.value.filter((item) => item.completed).length)
const overdueCount = computed(() => todos.value.filter((item) => {
  if (item.completed || !item.dueDate) return false
  const due = new Date(`${item.dueDate.slice(0, 10)}T23:59:59+08:00`)
  return due.getTime() < Date.now()
}).length)

async function loadData(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    todos.value = await todosApi.list(filter.value === 'all' ? undefined : filter.value === 'done')
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '待办加载失败'
  } finally {
    loading.value = false
  }
}

function openCreate(): void {
  editingId.value = undefined
  Object.assign(form, emptyForm())
  drawerVisible.value = true
  formRef.value?.clearValidate()
}

function openEdit(item: PortalTodo): void {
  editingId.value = item.id
  Object.assign(form, { title: item.title, description: item.description, priority: item.priority, dueDate: item.dueDate?.slice(0, 10) })
  drawerVisible.value = true
  formRef.value?.clearValidate()
}

async function save(): Promise<void> {
  if (!formRef.value || saving.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload = {
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
      dueDate: form.dueDate ? `${form.dueDate}T00:00:00` : undefined
    }
    if (editingId.value !== undefined) await todosApi.update(editingId.value, payload)
    else await todosApi.create(payload)
    ElMessage.success(editingId.value !== undefined ? '待办已更新' : '待办已创建')
    drawerVisible.value = false
    await loadData()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存失败')
  } finally {
    saving.value = false
  }
}

async function toggleComplete(item: PortalTodo): Promise<void> {
  operationBusyId.value = item.id
  try {
    const completed = !item.completed
    await todosApi.complete(item.id, completed)
    item.completed = completed
    item.completedTime = completed ? new Date().toISOString() : null
    ElMessage.success(completed ? '待办已完成' : '已恢复为进行中')
    if (filter.value !== 'all') await loadData()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '操作失败')
  } finally {
    operationBusyId.value = undefined
  }
}

async function remove(item: PortalTodo): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除待办“${item.title}”吗？`, '删除待办', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' })
  } catch {
    return
  }
  operationBusyId.value = item.id
  try {
    await todosApi.remove(item.id)
    ElMessage.success('待办已删除')
    todos.value = todos.value.filter((record) => record.id !== item.id)
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '删除失败')
  } finally {
    operationBusyId.value = undefined
  }
}

onMounted(loadData)
</script>

<template>
  <div class="page-container">
    <PageHeader title="我的待办" description="管理工作任务，让重要事项有序推进">
      <template #actions><el-button type="primary" @click="openCreate"><Plus :size="16" />新建待办</el-button></template>
    </PageHeader>

    <section class="todo-metrics">
      <div><span class="todo-metric-icon blue"><ListTodo :size="20" /></span><p>当前列表<strong>{{ todos.length }}</strong></p></div>
      <div><span class="todo-metric-icon orange"><Clock3 :size="20" /></span><p>进行中<strong>{{ pendingCount }}</strong></p></div>
      <div><span class="todo-metric-icon green"><CheckCircle2 :size="20" /></span><p>已完成<strong>{{ doneCount }}</strong></p></div>
      <div><span class="todo-metric-icon red"><CalendarDays :size="20" /></span><p>已逾期<strong>{{ overdueCount }}</strong></p></div>
    </section>

    <section class="filter-bar">
      <el-radio-group v-model="filter" @change="loadData"><el-radio-button value="all">全部</el-radio-button><el-radio-button value="pending">进行中</el-radio-button><el-radio-button value="done">已完成</el-radio-button></el-radio-group>
      <el-input v-model="searchInput" class="search-input" clearable placeholder="搜索待办标题或说明" :prefix-icon="Search" />
      <el-button :loading="loading" @click="loadData"><RefreshCw :size="15" />刷新</el-button>
    </section>

    <StatePanel :loading="loading" :error="loadError" :empty="!filteredTodos.length" empty-title="这里很清爽" empty-description="创建一项待办，开始安排今天的工作" @retry="loadData">
      <template #empty-action><el-button type="primary" @click="openCreate">新建待办</el-button></template>
      <section class="todo-list">
        <article v-for="item in filteredTodos" :key="item.id" class="todo-item" :class="{ completed: item.completed, focused: route.query.focus === String(item.id) }">
          <button class="todo-checkbox" :disabled="operationBusyId === item.id" :aria-label="item.completed ? '取消完成' : '完成待办'" @click="toggleComplete(item)">
            <Check v-if="item.completed" :size="17" /><Circle v-else :size="21" />
          </button>
          <div class="todo-body">
            <div class="todo-title-row"><h3>{{ item.title }}</h3><el-tag :type="priorityType(item.priority)" size="small" effect="plain">{{ priorityLabel(item.priority) }}优先级</el-tag></div>
            <p v-if="item.description">{{ item.description }}</p>
            <div class="todo-meta">
              <span :class="{ overdue: !item.completed && item.dueDate && new Date(`${item.dueDate.slice(0, 10)}T23:59:59+08:00`).getTime() < Date.now() }"><CalendarDays :size="14" />{{ item.dueDate ? `截止 ${item.dueDate.slice(0, 10)}` : '无截止日期' }}</span>
              <span v-if="item.completed"><CheckCircle2 :size="14" />完成于 {{ formatDateTime(item.completedTime) }}</span>
              <span v-else>创建于 {{ formatDateTime(item.createTime) }}</span>
            </div>
          </div>
          <div class="todo-actions">
            <el-button text :icon="Edit" @click="openEdit(item)">编辑</el-button>
            <el-button text type="danger" :icon="Trash2" :loading="operationBusyId === item.id" @click="remove(item)">删除</el-button>
          </div>
        </article>
      </section>
    </StatePanel>

    <el-drawer v-model="drawerVisible" :title="editingId !== undefined ? '编辑待办' : '新建待办'" :size="520" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="drawer-form">
        <el-form-item label="待办标题" prop="title"><el-input v-model="form.title" maxlength="120" show-word-limit placeholder="需要完成什么事情？" /></el-form-item>
        <el-form-item label="详细说明" prop="description"><el-input v-model="form.description" type="textarea" :rows="5" maxlength="1000" show-word-limit placeholder="补充任务背景、目标或备注" /></el-form-item>
        <div class="form-grid">
          <el-form-item label="优先级"><el-select v-model="form.priority"><el-option label="高优先级" value="HIGH" /><el-option label="中优先级" value="MEDIUM" /><el-option label="低优先级" value="LOW" /></el-select></el-form-item>
          <el-form-item label="截止日期"><el-date-picker v-model="form.dueDate" type="date" value-format="YYYY-MM-DD" placeholder="选择日期" style="width: 100%" /></el-form-item>
        </div>
      </el-form>
      <template #footer><el-button @click="drawerVisible = false">取消</el-button><el-button type="primary" :loading="saving" @click="save">保存待办</el-button></template>
    </el-drawer>
  </div>
</template>
