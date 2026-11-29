import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { tokenMemory } from '../api/request'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'login',
    component: () => import('../views/LoginView.vue'),
    meta: { title: '登录', public: true }
  },
  {
    path: '/',
    component: () => import('../layouts/PortalLayout.vue'),
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'dashboard', component: () => import('../views/DashboardView.vue'), meta: { title: '工作台', icon: 'LayoutDashboard' } },
      { path: 'apps', name: 'apps', component: () => import('../views/AppsView.vue'), meta: { title: '应用中心', icon: 'LayoutGrid' } },
      { path: 'messages', name: 'messages', component: () => import('../views/MessagesView.vue'), meta: { title: '消息中心', icon: 'Bell' } },
      { path: 'todos', name: 'todos', component: () => import('../views/TodosView.vue'), meta: { title: '我的待办', icon: 'ListTodo' } },
      { path: 'favorites', name: 'favorites', component: () => import('../views/AppCollectionView.vue'), meta: { title: '我的收藏', icon: 'Star' } },
      { path: 'recents', name: 'recents', component: () => import('../views/AppCollectionView.vue'), meta: { title: '最近访问', icon: 'History' } },
      { path: 'profile', name: 'profile', component: () => import('../views/ProfileView.vue'), meta: { title: '个人中心', icon: 'UserRound' } },
      { path: 'admin/apps', name: 'admin-apps', component: () => import('../views/AdminAppsView.vue'), meta: { title: '应用管理', icon: 'AppWindow', admin: true } },
      { path: 'audit', name: 'audit', component: () => import('../views/AuditView.vue'), meta: { title: '审计日志', icon: 'ScrollText', admin: true } },
      { path: 'monitor', name: 'monitor', component: () => import('../views/MonitorView.vue'), meta: { title: '监控运维', icon: 'Activity', admin: true } }
    ]
  },
  { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFoundView.vue'), meta: { title: '页面不存在' } }
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 })
})

router.beforeEach(async (to) => {
  if (to.meta.public) {
    const auth = useAuthStore()
    if (tokenMemory.get() && auth.user) {
      const redirect = to.query.redirect
      if (typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')) return { path: redirect }
      return { name: 'dashboard' }
    }
    return true
  }
  if (to.name === 'not-found') return true
  const auth = useAuthStore()
  const ready = await auth.initialize()
  if (!ready || !auth.user) {
    return { name: 'login', query: to.fullPath === '/dashboard' ? {} : { redirect: to.fullPath } }
  }
  if (to.meta.admin && !auth.isAdmin) return { name: 'dashboard' }
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · 门户` : '门户'
})

export default router
