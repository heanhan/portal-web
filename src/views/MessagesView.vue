<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bell, CheckCheck, Edit, Eye, Megaphone, Pin, Plus, RefreshCw, Search, Send, Trash2 } from 'lucide-vue-next'
import { ElMessage, ElMessageBox, type FormInstance, type FormRules } from 'element-plus'
import PageHeader from '../components/PageHeader.vue'
import StatePanel from '../components/StatePanel.vue'
import { useAuthStore } from '../stores/auth'
import { announcementsApi } from '../api/announcements'
import { announcementTypeLabel, formatDateTime, isEnabled, levelLabel, levelType } from '../utils/format'
import type { Announcement, AnnouncementEditableFields, MessageSummary, PageResult, PortalMessage } from '../types'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const activeTab = ref<'announcements' | 'messages'>('announcements')
const announcements = ref<PageResult<Announcement>>({ records: [], total: 0, current: 1, size: 10 })
const summary = ref<MessageSummary>({ unreadAnnouncements: 0, unreadTodos: 0, items: [] })
const page = ref(1)
const size = ref(10)
const unreadOnly = ref(false)
const manageMode = ref(false)
const announcementStatus = ref<number | ''>('')
const announcementKeywordInput = ref('')
const announcementKeyword = ref('')
const messageUnreadOnly = ref(false)
const loading = ref(true)
const loadingMessages = ref(true)
const loadError = ref('')
const messageError = ref('')
const detail = ref<Announcement | PortalMessage | null>(null)
const detailKind = ref<'announcement' | 'message'>('announcement')
const detailVisible = ref(false)
const editorVisible = ref(false)
const saving = ref(false)
const editingId = ref<number | string>()
const formRef = ref<FormInstance>()
const operationBusyId = ref<number | string>()

function emptyForm(): AnnouncementEditableFields {
  return { title: '', content: '', type: 'NOTICE', level: 'NORMAL', status: 1, pinned: false, expireTime: undefined }
}
const form = reactive<AnnouncementEditableFields>(emptyForm())
const rules: FormRules<AnnouncementEditableFields> = {
  title: [{ required: true, message: '请输入公告标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入公告内容', trigger: 'blur' }]
}
const visibleMessages = computed(() => summary.value.items.filter((item) => !messageUnreadOnly.value || !item.read))
const mainLoading = computed(() => activeTab.value === 'announcements' ? loading.value : loadingMessages.value)
const mainError = computed(() => activeTab.value === 'announcements' ? loadError.value : messageError.value)

async function loadAnnouncements(): Promise<void> {
  loading.value = true
  loadError.value = ''
  try {
    if (manageMode.value && auth.isAdmin) {
      announcements.value = await announcementsApi.adminPage({
        page: page.value,
        size: size.value,
        keyword: announcementKeyword.value,
        status: announcementStatus.value === '' ? undefined : announcementStatus.value
      })
    } else {
      announcements.value = await announcementsApi.page({ page: page.value, size: size.value, unreadOnly: unreadOnly.value })
    }
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '公告加载失败'
  } finally {
    loading.value = false
  }
}

async function loadMessages(): Promise<void> {
  loadingMessages.value = true
  messageError.value = ''
  try {
    summary.value = await announcementsApi.messages()
  } catch (error) {
    messageError.value = error instanceof Error ? error.message : '消息加载失败'
  } finally {
    loadingMessages.value = false
  }
}

async function loadActive(): Promise<void> {
  if (activeTab.value === 'announcements') await loadAnnouncements()
  else await loadMessages()
}

function searchAnnouncements(): void {
  announcementKeyword.value = announcementKeywordInput.value.trim()
  page.value = 1
  void loadAnnouncements()
}

function resetAnnouncementFilters(): void {
  announcementKeywordInput.value = ''
  announcementKeyword.value = ''
  announcementStatus.value = ''
  page.value = 1
  void loadAnnouncements()
}

function toggleManageMode(): void {
  manageMode.value = !manageMode.value
  unreadOnly.value = false
  page.value = 1
  resetAnnouncementFilters()
}

async function refreshAll(): Promise<void> {
  await Promise.all([loadAnnouncements(), loadMessages()])
}

async function openAnnouncement(item: Announcement): Promise<void> {
  detailKind.value = 'announcement'
  detail.value = item
  detailVisible.value = true
  if (manageMode.value || item.read) return
  try {
    await announcementsApi.read(item.id)
    item.read = true
    if (unreadOnly.value) {
      announcements.value.records = announcements.value.records.filter((record) => record.id !== item.id)
      announcements.value.total = Math.max(0, announcements.value.total - 1)
    }
    await loadMessages()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '标记已读失败')
  }
}

function openMessage(item: PortalMessage): void {
  detailKind.value = 'message'
  detail.value = item
  detailVisible.value = true
}

function messageAnnouncementId(item: PortalMessage): number | string | undefined {
  if (/announcement|notice/i.test(item.type)) return item.id
  const matched = item.link?.match(/announcements?\/(\d+)/i)
  return matched?.[1]
}

async function markMessageRead(item: PortalMessage): Promise<void> {
  const id = messageAnnouncementId(item)
  if (id === undefined) return
  try {
    await announcementsApi.read(id)
    item.read = true
    await loadMessages()
    ElMessage.success('已标记为已读')
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '标记已读失败')
  }
}

function safeMessageLink(link?: string): string | null {
  if (!link) return null
  if ((link.startsWith('/') && !link.startsWith('//')) || /^https?:\/\//i.test(link)) return link
  return null
}

function openLink(link?: string): void {
  const safe = safeMessageLink(link)
  if (!safe) return
  if (safe.startsWith('http')) window.open(safe, '_blank', 'noopener,noreferrer')
  else router.push(safe)
}

function openCreate(): void {
  editingId.value = undefined
  Object.assign(form, emptyForm())
  editorVisible.value = true
  formRef.value?.clearValidate()
}

function openEdit(item: Announcement): void {
  editingId.value = item.id
  Object.assign(form, {
    title: item.title, content: item.content, type: item.type, level: item.level,
    status: isEnabled(item.status) ? 1 : 0, pinned: item.pinned,
    expireTime: item.expireTime ? item.expireTime.replace('T', ' ').slice(0, 19) : undefined
  })
  editorVisible.value = true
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
      content: form.content.trim(),
      expireTime: form.expireTime ? form.expireTime.replace(' ', 'T') : undefined
    }
    if (editingId.value !== undefined) await announcementsApi.update(editingId.value, payload)
    else await announcementsApi.create(payload)
    ElMessage.success(editingId.value !== undefined ? '公告已更新' : '公告已创建')
    editorVisible.value = false
    await refreshAll()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '保存失败')
  } finally {
    saving.value = false
  }
}

async function toggleStatus(item: Announcement): Promise<void> {
  operationBusyId.value = item.id
  try {
    const status = isEnabled(item.status) ? 0 : 1
    await announcementsApi.updateStatus(item.id, status)
    item.status = status
    ElMessage.success(status ? '公告已发布' : '公告已下线')
    if (announcements.value.records.length === 1 && page.value > 1 && (!manageMode.value || announcementStatus.value !== '')) page.value -= 1
    await Promise.all([loadAnnouncements(), loadMessages()])
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '状态更新失败')
  } finally {
    operationBusyId.value = undefined
  }
}

async function remove(item: Announcement): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除公告“${item.title}”吗？`, '删除公告', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' })
  } catch {
    return
  }
  try {
    await announcementsApi.remove(item.id)
    ElMessage.success('公告已删除')
    await refreshAll()
  } catch (error) {
    ElMessage.error(error instanceof Error ? error.message : '删除失败')
  }
}

async function openFromQuery(): Promise<void> {
  if (route.query.tab === 'messages') activeTab.value = 'messages'
  if (route.query.unreadOnly === 'true') unreadOnly.value = true
  await refreshAll()
  const id = route.query.announcement
  if (!id) return
  let item = announcements.value.records.find((record) => String(record.id) === String(id))
  if (!item) {
    const maxPage = Math.min(20, Math.max(1, Math.ceil(announcements.value.total / 100)))
    for (let current = 1; current <= maxPage && !item; current += 1) {
      try {
        const result = await announcementsApi.page({ page: current, size: 100, unreadOnly: false })
        item = result.records.find((record) => String(record.id) === String(id))
      } catch (error) {
        ElMessage.error(error instanceof Error ? error.message : '公告详情加载失败')
        return
      }
    }
  }
  if (item) await openAnnouncement(item)
  else ElMessage.info('该公告不存在或已被删除')
}

onMounted(openFromQuery)
</script>

<template>
  <div class="page-container">
    <PageHeader title="消息中心" description="集中查看公告通知与个人消息">
      <template #actions>
        <el-button v-if="auth.isAdmin" type="primary" @click="openCreate"><Plus :size="16" />发布公告</el-button>
        <el-button :loading="mainLoading" @click="loadActive"><RefreshCw :size="15" />刷新</el-button>
      </template>
    </PageHeader>

    <div class="message-tabs">
      <button :class="{ active: activeTab === 'announcements' }" @click="activeTab = 'announcements'; loadActive()">
        <Megaphone :size="18" />公告通知 <el-badge :value="summary.unreadAnnouncements" :hidden="!summary.unreadAnnouncements" :max="99" />
      </button>
      <button :class="{ active: activeTab === 'messages' }" @click="activeTab = 'messages'; loadActive()">
        <Bell :size="18" />我的消息 <el-badge :value="summary.items.filter((item) => !item.read).length" :hidden="summary.items.every((item) => item.read)" :max="99" />
      </button>
    </div>

    <section v-if="activeTab === 'announcements'" class="message-content">
      <div class="filter-bar message-filter-bar">
        <template v-if="manageMode">
          <el-input v-model="announcementKeywordInput" class="search-input" clearable placeholder="搜索公告标题或内容" :prefix-icon="Search" @keyup.enter="searchAnnouncements" @clear="searchAnnouncements" />
          <el-select v-model="announcementStatus" class="category-select" placeholder="全部状态" clearable @change="page = 1; loadAnnouncements()">
            <el-option label="已发布" :value="1" /><el-option label="草稿/下线" :value="0" />
          </el-select>
          <el-button type="primary" @click="searchAnnouncements">搜索</el-button>
          <el-button @click="resetAnnouncementFilters">重置</el-button>
        </template>
        <el-switch v-else v-model="unreadOnly" active-text="仅看未读" inline-prompt @change="page = 1; loadAnnouncements()" />
        <el-button v-if="auth.isAdmin" text @click="toggleManageMode">{{ manageMode ? '返回公告' : '公告管理' }}</el-button>
        <span class="filter-result">共 {{ announcements.total }} 条公告</span>
      </div>
      <StatePanel :loading="loading" :error="loadError" :empty="!announcements.records.length" :empty-description="unreadOnly ? '没有未读公告' : '暂无公告通知'" @retry="loadAnnouncements">
        <div class="announcement-list">
          <article v-for="item in announcements.records" :key="item.id" class="announcement-item" :class="{ unread: !manageMode && !item.read }">
            <div class="announcement-item-icon"><Megaphone :size="20" /></div>
            <div class="announcement-item-body">
              <button class="announcement-title" @click="openAnnouncement(item)">
                <Pin v-if="item.pinned" :size="14" class="pin-icon" />
                <strong>{{ item.title }}</strong>
                <el-tag v-if="!manageMode && !item.read" type="danger" size="small" effect="plain">未读</el-tag>
                <el-tag v-if="manageMode" :type="isEnabled(item.status) ? 'success' : 'info'" size="small" effect="plain">{{ isEnabled(item.status) ? '已发布' : '草稿/下线' }}</el-tag>
              </button>
              <p>{{ item.content }}</p>
              <div class="announcement-meta">
                <el-tag size="small" effect="plain">{{ announcementTypeLabel(item.type) }}</el-tag>
                <el-tag size="small" :type="levelType(item.level)" effect="plain">{{ levelLabel(item.level) }}</el-tag>
                <span>{{ item.publisherName }}</span><span>{{ formatDateTime(item.publishTime) }}</span>
              </div>
            </div>
            <div v-if="auth.isAdmin" class="announcement-admin-actions">
              <el-button text :icon="Edit" @click="openEdit(item)">编辑</el-button>
              <el-button text :type="isEnabled(item.status) ? 'warning' : 'success'" :loading="operationBusyId === item.id" @click="toggleStatus(item)">{{ isEnabled(item.status) ? '下线' : '发布' }}</el-button>
              <el-button text type="danger" :icon="Trash2" @click="remove(item)">删除</el-button>
            </div>
          </article>
        </div>
        <div class="pagination-wrapper"><el-pagination v-model:current-page="page" v-model:page-size="size" :total="announcements.total" :page-sizes="[10, 20, 50]" layout="total, sizes, prev, pager, next" background @current-change="loadAnnouncements" @size-change="page = 1; loadAnnouncements()" /></div>
      </StatePanel>
    </section>

    <section v-else class="message-content">
      <div class="filter-bar message-filter-bar">
        <el-switch v-model="messageUnreadOnly" active-text="仅看未读" inline-prompt />
        <span class="filter-result">{{ visibleMessages.length }} 条消息 · {{ summary.unreadTodos }} 项待办提醒</span>
        <el-button text @click="router.push('/todos')">查看待办</el-button>
      </div>
      <StatePanel :loading="loadingMessages" :error="messageError" :empty="!visibleMessages.length" empty-description="暂无个人消息" @retry="loadMessages">
        <div class="personal-message-list">
          <button v-for="item in visibleMessages" :key="item.id" class="personal-message-item" :class="{ unread: !item.read }" @click="openMessage(item)">
            <span class="message-unread-dot" :class="{ online: item.read }" />
            <div><strong>{{ item.title }}</strong><p>{{ item.content }}</p><small>{{ formatDateTime(item.time) }}</small></div>
            <Eye :size="17" />
          </button>
        </div>
      </StatePanel>
    </section>

    <el-dialog v-model="detailVisible" :title="detailKind === 'announcement' ? '公告详情' : '消息详情'" width="620" class="detail-dialog">
      <template v-if="detail">
        <div class="detail-heading">
          <h2>{{ detail.title }}</h2>
          <div v-if="detailKind === 'announcement'" class="announcement-meta">
            <el-tag size="small" effect="plain">{{ announcementTypeLabel((detail as Announcement).type) }}</el-tag>
            <span>{{ (detail as Announcement).publisherName }}</span><span>{{ formatDateTime((detail as Announcement).publishTime) }}</span>
          </div>
          <span v-else class="detail-time">{{ formatDateTime((detail as PortalMessage).time) }}</span>
        </div>
        <div class="detail-content">{{ detail.content }}</div>
        <div v-if="detailKind === 'message'" class="detail-message-actions">
          <el-button v-if="safeMessageLink((detail as PortalMessage).link)" @click="openLink((detail as PortalMessage).link)">查看关联内容</el-button>
          <el-button v-if="!(detail as PortalMessage).read && messageAnnouncementId(detail as PortalMessage) !== undefined" type="primary" @click="markMessageRead(detail as PortalMessage)"><CheckCheck :size="15" />标记已读</el-button>
          <span v-else-if="!(detail as PortalMessage).read" class="muted-text">此类消息由系统自动管理</span>
        </div>
      </template>
      <template #footer><el-button type="primary" @click="detailVisible = false">知道了</el-button></template>
    </el-dialog>

    <el-drawer v-model="editorVisible" :title="editingId !== undefined ? '编辑公告' : '发布公告'" :size="560" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" class="drawer-form">
        <el-form-item label="公告标题" prop="title"><el-input v-model="form.title" maxlength="100" show-word-limit placeholder="请输入公告标题" /></el-form-item>
        <el-form-item label="公告内容" prop="content"><el-input v-model="form.content" type="textarea" :rows="8" maxlength="3000" show-word-limit placeholder="请输入公告正文" /></el-form-item>
        <div class="form-grid">
          <el-form-item label="公告类型"><el-select v-model="form.type"><el-option label="通知公告" value="NOTICE" /><el-option label="系统消息" value="SYSTEM" /><el-option label="活动资讯" value="ACTIVITY" /></el-select></el-form-item>
          <el-form-item label="重要程度"><el-select v-model="form.level"><el-option label="普通" value="NORMAL" /><el-option label="重要" value="IMPORTANT" /><el-option label="紧急" value="URGENT" /></el-select></el-form-item>
        </div>
        <div class="form-grid">
          <el-form-item label="发布时间状态"><el-radio-group v-model="form.status"><el-radio :value="1">发布</el-radio><el-radio :value="0">草稿</el-radio></el-radio-group></el-form-item>
          <el-form-item label="有效期"><el-date-picker v-model="form.expireTime" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="不设置则长期有效" style="width: 100%" /></el-form-item>
        </div>
        <div class="form-switches"><div><span>置顶显示</span><el-switch v-model="form.pinned" /></div></div>
      </el-form>
      <template #footer><el-button @click="editorVisible = false">取消</el-button><el-button type="primary" :loading="saving" @click="save"><Send :size="15" />保存</el-button></template>
    </el-drawer>
  </div>
</template>
