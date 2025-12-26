<template>
  <div class="min-h-screen bg-gray-50">
    <nav class="bg-white shadow">
      <div class="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold text-primary-600">XAPlanz</h1>
          <p class="text-sm text-gray-600">{{ site?.name || 'Site' }} - Plans</p>
        </div>
        <button @click="goBack" class="btn-secondary">Back to Sites</button>
      </div>
    </nav>

    <div class="max-w-7xl mx-auto px-4 py-8">
      <div class="flex justify-between items-center mb-8">
        <h2 class="text-3xl font-bold">Plans</h2>
        <button @click="showCreateForm = !showCreateForm" class="btn-primary">
          {{ showCreateForm ? 'Cancel' : 'New Plan' }}
        </button>
      </div>

      <div v-if="showCreateForm" class="card mb-8 max-w-md">
        <h3 class="text-xl font-bold mb-4">Create New Plan</h3>
        <form @submit.prevent="createPlan" class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">Plan Title</label>
            <input
              v-model="planTitle"
              type="text"
              class="input"
              placeholder="e.g. VIP Reception Setup"
              required
            />
          </div>
          <button type="submit" class="btn-primary w-full" :disabled="loading">
            {{ loading ? 'Creating...' : 'Create Plan' }}
          </button>
        </form>
      </div>

      <div v-if="loading && !showCreateForm" class="text-center py-8">
        <p>Loading plans...</p>
      </div>

      <div v-else-if="plansStore.plans.length === 0" class="text-center py-8">
        <p class="text-gray-500">No plans yet. Create one to get started!</p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div
          v-for="plan in plansStore.plans"
          :key="plan.id"
          class="card hover:shadow-lg transition-shadow"
        >
          <h3 class="text-xl font-bold mb-2">{{ plan.title }}</h3>
          <p class="text-sm text-gray-500 mb-4">v{{ plan.version }}</p>
          <p class="text-xs text-gray-400 mb-4">
            Updated: {{ new Date(plan.updated_at).toLocaleDateString() }}
          </p>
          <div class="flex gap-2">
            <button @click="editPlan(plan.id)" class="flex-1 btn-primary text-sm">Edit</button>
            <button @click="deletePlan(plan.id)" class="flex-1 btn-danger text-sm">Delete</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useSitesStore } from '@/stores/sites'
import { usePlansStore } from '@/stores/plans'
import type { Site } from '@/lib/types'

const route = useRoute()
const router = useRouter()
const sitesStore = useSitesStore()
const plansStore = usePlansStore()

const site = ref<Site | null>(null)
const showCreateForm = ref(false)
const planTitle = ref('')
const loading = ref(false)

const siteId = route.params.siteId as string

onMounted(async () => {
  loading.value = true
  site.value = await sitesStore.fetchSiteById(siteId)
  await plansStore.fetchPlansBySite(siteId)
  loading.value = false
})

async function createPlan() {
  loading.value = true
  const result = await plansStore.createPlan({
    site_id: siteId,
    title: planTitle.value,
  })
  loading.value = false

  if (result) {
    planTitle.value = ''
    showCreateForm.value = false
  }
}

function editPlan(planId: string) {
  router.push(`/sites/${siteId}/plans/${planId}`)
}

async function deletePlan(planId: string) {
  if (confirm('Are you sure you want to delete this plan?')) {
    await plansStore.deletePlan(planId)
  }
}

function goBack() {
  router.push('/sites')
}
</script>
