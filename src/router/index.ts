import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import LoginPage from '@/pages/LoginPage.vue'
import SitesPage from '@/pages/SitesPage.vue'
import SitePlansPage from '@/pages/SitePlansPage.vue'
import PlanEditorPage from '@/pages/PlanEditorPage.vue'
import ShareViewerPage from '@/pages/ShareViewerPage.vue'
import NotFound from '@/pages/NotFound.vue'

const routes = [
  {
    path: '/',
    redirect: '/sites',
  },
  {
    path: '/login',
    component: LoginPage,
    meta: { requiresAuth: false },
  },
  {
    path: '/sites',
    component: SitesPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/sites/:siteId/plans',
    component: SitePlansPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/sites/:siteId/plans/:planId',
    component: PlanEditorPage,
    meta: { requiresAuth: true },
  },
  {
    path: '/share/:token',
    component: ShareViewerPage,
    meta: { requiresAuth: false },
  },
  {
    path: '/:pathMatch(.*)*',
    component: NotFound,
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
})

router.beforeEach(async (to, from, next) => {
  const authStore = useAuthStore()

  // Check auth on first load
  if (!authStore.user && to.meta.requiresAuth !== false) {
    await authStore.checkAuth()
  }

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    next('/login')
  } else if (to.path === '/login' && authStore.isAuthenticated) {
    next('/sites')
  } else {
    next()
  }
})

export default router
