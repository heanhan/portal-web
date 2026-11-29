import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { appsApi } from '../api/apps'
import type { PortalApp } from '../types'
import { isEnabled } from '../utils/format'

export function useAppActions() {
  const favoriteBusyId = ref<number | string>()
  const launchBusyId = ref<number | string>()

  async function toggleFavorite(app: PortalApp): Promise<void> {
    if (favoriteBusyId.value !== undefined) return
    favoriteBusyId.value = app.id
    try {
      if (app.favorited) await appsApi.unfavorite(app.id)
      else await appsApi.favorite(app.id)
      app.favorited = !app.favorited
      ElMessage.success(app.favorited ? '已添加到收藏' : '已取消收藏')
    } catch (error) {
      ElMessage.error(error instanceof Error ? error.message : '收藏操作失败')
    } finally {
      favoriteBusyId.value = undefined
    }
  }

  async function launchApp(app: PortalApp): Promise<void> {
    if (launchBusyId.value !== undefined) return
    if (!isEnabled(app.status)) {
      ElMessage.warning('该应用已停用')
      return
    }
    launchBusyId.value = app.id
    // 在点击的同步阶段打开窗口，避免异步申请 SSO 票据后被浏览器拦截。
    const popup = window.open('', '_blank')
    if (popup) popup.opener = null
    try {
      const result = await appsApi.visit(app.id)
      if (popup) popup.location.replace(result.launchUrl)
      else {
        const opened = window.open(result.launchUrl, '_blank', 'noopener,noreferrer')
        if (!opened) {
          ElMessage.warning('访问票据已获取，但浏览器拦截了新窗口，请允许弹出窗口后重试')
          return
        }
      }
      ElMessage.success(`正在打开 ${app.appName}`)
    } catch (error) {
      popup?.close()
      ElMessage.error(error instanceof Error ? error.message : '应用访问失败，请稍后重试')
    } finally {
      launchBusyId.value = undefined
    }
  }

  return { favoriteBusyId, launchBusyId, toggleFavorite, launchApp }
}
