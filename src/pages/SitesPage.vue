<template>
  <div class="min-h-screen bg-gray-50">
    <nav class="bg-white shadow">
      <div class="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
        <h1 class="text-2xl font-bold text-primary-600">XAPlanz</h1>
        <button @click="logout" class="btn-secondary text-sm">Log Out</button>
      </div>
    </nav>

    <div class="max-w-7xl mx-auto px-4 py-8">
      <h2 class="text-3xl font-bold mb-8">Your Sites</h2>

      <button @click="showCreateForm = !showCreateForm" class="btn-primary mb-6">
        {{ showCreateForm ? 'Cancel' : 'New Site' }}
      </button>

      <SiteMapCreator
        v-if="showCreateForm"
        @close="showCreateForm = false"
        @created="onSiteCreated"
      />

      <div v-if="loading && !showCreateForm" class="text-center py-8">
        <p>Loading sites...</p>
      </div>

      <div v-else-if="sitesStore.sites.length === 0" class="text-center py-8">
        <p class="text-gray-500">No sites yet. Create one to get started!</p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div
          v-for="site in sitesStore.sites"
          :key="site.id"
          class="card cursor-pointer hover:shadow-lg transition-shadow"
          @click="goToSite(site.id)"
        >
          <h3 class="text-xl font-bold mb-2">{{ site.name }}</h3>
          <p class="text-sm text-gray-500 mb-4">
            {{ site.center_lat.toFixed(4) }}, {{ site.center_lng.toFixed(4) }}
          </p>
          <div class="flex gap-2">
            <button @click.stop="viewSitePlans(site.id)" class="flex-1 btn-primary text-sm">
              View Plans
            </button>
            <button @click.stop="deleteSite(site.id)" class="flex-1 btn-danger text-sm">
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useSitesStore } from '@/stores/sites'
import SiteMapCreator from '@/components/SiteMapCreator.vue'
import type { CreateSiteInput } from '@/lib/types'

const router = useRouter()
const authStore = useAuthStore()
const sitesStore = useSitesStore()

const showCreateForm = ref(false)
const loading = ref(false)
const formData = ref<CreateSiteInput>({
  name: '',
  center_lat: 40.7128,
  center_lng: -74.006,
  zoom: 12,
})

onMounted(() => {
  sitesStore.fetchSites()
})

function onSiteCreated(siteId: string) {
  showCreateForm.value = false
  router.push(`/sites/${siteId}/plans`)
}

function viewSitePlans(siteId: string) {
  router.push(`/sites/${siteId}/plans`)
}

function goToSite(siteId: string) {
  router.push(`/sites/${siteId}/plans`)
}

async function deleteSite(siteId: string) {
  if (confirm('Are you sure you want to delete this site?')) {
    await sitesStore.deleteSite(siteId)
  }
}

async function logout() {
  await authStore.logout()
  router.push('/login')
}
</script>
