<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { Edit, Plus, RefreshCw, Search, Trash2 } from 'lucide-vue-next'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import PageHeader from '../components/PageHeader.vue'
import StatePanel from '../components/StatePanel.vue'
import PortalIcon from '../components/PortalIcon.vue'
import StatusTag from '../components/StatusTag.vue'
import { appsApi } from '../api/apps'
import { formatDateTime, isEnabled } from '../utils/format'
import { appTheme } from '../utils/appTheme'
import type { AppEditableFields, PageResult, PortalApp } from '../types'

const records = ref<PortalApp[]>([])
const total = ref(0)
const page = ref(1)
const size = ref(10)
const keywordInput = ref('')
const keyword = ref('')
const statusFilter = ref<number | ''>('')
const loading = ref(true)
const loadError = ref('')
const drawerVisible = ref(false)
const saving = ref(false)
const editingId = ref<number | string>()
const formRef = ref<FormInstance>()
const operationBusyId = ref<number | string>()

function emptyForm(): AppEditableFields {
  return { appKey: '', appCode: '', appName: '', description: '', icon: 'AppWindow', category: '', url: '', status: 1, sort: 0, visible: true, ssoEnabled: true, owner: '', healthPath: '/actuator/health' }
}
const form = reactive<AppEditableFields>(emptyForm())
const rules: FormRules<AppEditableFields> = {
  appKey: [
    { required: true, message: '请输入应用标识', trigger: 'blur' },
    { pattern: /^[A-Za-z][A-Za-z0-9_-]*$/, message: '以字母开头，仅可包含字母、数字、下划线和连字符', trigger: 'blur' }
  ],
  appCode: [{ required: true, message: '请输入应用编码', trigger: 'blur' }],
  appName: [{ required: true, message: '请输入应用名称', trigger: 'blur' }],
  category: [{ required: true, message: '请输入应用分类', trigger: 'blur' }],
  url: [
    { required: true, message: '请输入应用地址', trigger: 'blur' },
    { type: 'url', message: '请输入有效的 HTTP(S) 地址', trigger: 'blur' }
  ]
}

async function loadData(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    const result = await appsApi.adminPage({
      page: page.value,
      size: size.value,
      keyword: keyword.value,
      status: statusFilter.value === '' ? undefined : statusFilter.value
    })
    records.value = result.records
    total.value = result.total
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '应用列表加载失败'
  } finally {
    loading.value = false
  }
}

function search(): void {
  keyword.value = keywordInput.value.trim()
  page.value = 1
  void loadData()
}

function reset(): void {
  keywordInput.value = ''
  keyword.value = ''
  statusFilter.value = ''
  page.value = 1
  void loadData()
}

function openCreate(): void {
  editingId.value = undefined
  Object.assign(form, emptyForm())
  drawerVisible.value = true
  formRef.value?.clearValidate()
}

function openEdit(row: PortalApp): void {
  editingId.value = row.id
  Object.assign(form, {
    appKey: row.appKey, appCode: row.appCode, appName: row.appName, description: row.description,
    icon: row.icon, category: row.category, url: row.url, status: isEnabled(row.status) ? 1 : 0,
    sort: row.sort, visible: row.visible, ssoEnabled: row.ssoEnabled, owner: row.owner,
    healthPath: row.healthPath || '/actuator/health'
  })
  drawerVisible.value = true
  formRef.value?.clearValidate()
}

async function save(): Promise<void> {
  if (!formRef.value || saving.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    const payload: AppEditableFields = {
      ...form,
      appKey: form.appKey.trim(), appCode: form.appCode.trim(), appName: form.appName.trim(),
      description: form.description.trim(), icon: form.icon.trim(), category: form.category.trim(),
      url: form.url.trim(), owner: form.owner.trim(), healthPath: form.healthPath.trim() || '/actuator/health'
    }
    if (editingId.value !== undefined) await appsApi.update(editingId.value, payload)
    else await appsApi.create(payload)
    ElMessage.success(editingId.value !== undefined ? '应用已更新' : '应用已创建')
    drawerVisible.value = false
    await loadData()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存失败')
  } finally {
    saving.value = false
  }
}

async function toggleStatus(row: PortalApp): Promise<void> {
  operationBusyId.value = row.id
  try {
    const status = isEnabled(row.status) ? 0 : 1
    await appsApi.updateStatus(row.id, status)
    row.status = status
    ElMessage.success(status ? '应用已启用' : '应用已停用')
    if (records.value.length === 1 && page.value > 1 && statusFilter.value !== '') page.value -= 1
    await loadData()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '状态更新失败')
  } finally {
    operationBusyId.value = undefined
  }
}

async function remove(row: PortalApp): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除应用“${row.appName}”吗？此操作不可撤销。`, '删除应用', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' })
  } catch {
    return
  }
  operationBusyId.value = row.id
  try {
    await appsApi.remove(row.id)
    ElMessage.success('应用已删除')
    if (records.value.length === 1 && page.value > 1) page.value -= 1
    await loadData()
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
    <PageHeader title="应用管理" description="维护门户应用、访问地址与发布状态">
      <template #actions><el-button type="primary" @click="openCreate"><Plus :size="16" />新增应用</el-button></template>
    </PageHeader>
    <section class="filter-bar">
      <el-input v-model="keywordInput" class="search-input" clearable placeholder="搜索应用名称、标识或编码" :prefix-icon="Search" @keyup.enter="search" @clear="search" />
      <el-select v-model="statusFilter" class="category-select" placeholder="全部状态" clearable @change="page = 1; loadData()">
        <el-option label="已启用" :value="1" /><el-option label="已停用" :value="0" />
      </el-select>
      <el-button type="primary" @click="search"><Search :size="15" />搜索</el-button>
      <el-button @click="reset">重置</el-button>
      <span class="filter-result">共 {{ total }} 个应用</span>
    </section>

    <StatePanel :loading="loading" :error="loadError" :empty="!records.length" empty-description="暂无应用，点击新增创建第一个入口" @retry="loadData">
      <template #empty-action><el-button type="primary" @click="openCreate">新增应用</el-button></template>
      <section class="panel table-panel">
        <div v-if="records.length" class="table-scroll">
          <el-table :data="records" row-key="id" style="width: 100%">
            <el-table-column label="应用" min-width="210">
              <template #default="{ row }">
                <div class="table-app-name">
                  <span class="table-app-icon" :style="{ background: appTheme(row.appKey).background, color: appTheme(row.appKey).color }"><PortalIcon :name="row.icon" :size="20" /></span>
                  <div><strong>{{ row.appName }}</strong><small>{{ row.appKey }} · {{ row.appCode }}</small></div>
                </div>
              </template>
            </el-table-column>
            <el-table-column prop="category" label="分类" min-width="100" />
            <el-table-column prop="url" label="访问地址" min-width="190" show-overflow-tooltip />
            <el-table-column prop="owner" label="负责人" min-width="90" />
            <el-table-column prop="sort" label="排序" width="70" align="center" />
            <el-table-column label="状态" width="100" align="center"><template #default="{ row }"><StatusTag :value="row.status" /></template></el-table-column>
            <el-table-column label="更新时间" width="165"><template #default="{ row }">{{ formatDateTime(row.updateTime) }}</template></el-table-column>
            <el-table-column label="操作" width="190" fixed="right" align="center">
              <template #default="{ row }">
                <el-button text type="primary" :icon="Edit" @click="openEdit(row)">编辑</el-button>
                <el-button text :type="isEnabled(row.status) ? 'warning' : 'success'" :loading="operationBusyId === row.id" @click="toggleStatus(row)">{{ isEnabled(row.status) ? '停用' : '启用' }}</el-button>
                <el-button text type="danger" :icon="Trash2" :disabled="operationBusyId === row.id" @click="remove(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
        </div>
        <el-empty v-else description="当前筛选条件下没有应用" :image-size="75" />
        <div class="pagination-wrapper">
          <el-pagination v-model:current-page="page" v-model:page-size="size" :total="total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" background @current-change="loadData" @size-change="page = 1; loadData()" />
        </div>
      </section>
    </StatePanel>

    <el-drawer v-model="drawerVisible" :title="editingId !== undefined ? '编辑应用' : '新增应用'" :size="560" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="drawer-form">
        <div class="form-grid">
          <el-form-item label="应用标识" prop="appKey"><el-input v-model="form.appKey" placeholder="如 crm-system" /></el-form-item>
          <el-form-item label="应用编码" prop="appCode"><el-input v-model="form.appCode" placeholder="如 CRM" /></el-form-item>
        </div>
        <el-form-item label="应用名称" prop="appName"><el-input v-model="form.appName" placeholder="请输入应用名称" /></el-form-item>
        <el-form-item label="应用说明" prop="description"><el-input v-model="form.description" type="textarea" :rows="3" maxlength="300" show-word-limit placeholder="简要说明应用用途" /></el-form-item>
        <div class="form-grid">
          <el-form-item label="应用分类" prop="category"><el-input v-model="form.category" placeholder="如 办公协同" /></el-form-item>
          <el-form-item label="负责人" prop="owner"><el-input v-model="form.owner" placeholder="请输入负责人" /></el-form-item>
        </div>
        <el-form-item label="访问地址" prop="url"><el-input v-model="form.url" placeholder="https://example.com" /></el-form-item>
        <el-form-item label="健康检查地址" prop="healthPath"><el-input v-model="form.healthPath" placeholder="/actuator/health" /></el-form-item>
        <div class="form-grid">
          <el-form-item label="图标"><el-input v-model="form.icon" placeholder="lucide 图标名、emoji 或图片 URL" /></el-form-item>
          <el-form-item label="排序"><el-input-number v-model="form.sort" :min="0" :max="9999" /></el-form-item>
        </div>
        <el-form-item label="状态"><el-radio-group v-model="form.status"><el-radio :value="1">启用</el-radio><el-radio :value="0">停用</el-radio></el-radio-group></el-form-item>
        <div class="form-switches">
          <div><span>门户可见</span><el-switch v-model="form.visible" /></div>
          <div><span>启用 SSO</span><el-switch v-model="form.ssoEnabled" /></div>
        </div>
      </el-form>
      <template #footer><el-button @click="drawerVisible = false">取消</el-button><el-button type="primary" :loading="saving" @click="save">保存</el-button></template>
    </el-drawer>
  </div>
</template>
