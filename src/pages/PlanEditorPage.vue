<template>
  <div class="min-h-screen bg-gray-100 flex flex-col">
    <nav class="bg-white shadow">
      <div class="max-w-full mx-auto px-4 py-4 flex justify-between items-center">
        <div>
          <h1 class="text-2xl font-bold text-primary-600">XAPlanz</h1>
          <p class="text-sm text-gray-600">
            {{ currentPlan?.title || 'Plan' }} v{{ currentPlan?.version || 1 }}
          </p>
        </div>
        <div class="flex gap-2">
          <button @click="generateShareLink" class="btn-secondary" :disabled="loading">
            Share
          </button>
          <button @click="savePlan" class="btn-primary" :disabled="loading">
            {{ loading ? 'Saving...' : 'Save' }}
          </button>
          <button @click="goBack" class="btn-secondary">Back</button>
        </div>
      </div>
    </nav>

    <div v-if="loading && !currentPlan" class="flex-1 flex items-center justify-center">
      <p>Loading plan...</p>
    </div>

    <div v-else-if="currentPlan" class="flex-1 overflow-hidden">
      <MapEditor
        ref="mapEditor"
        :plan="currentPlan"
        :site="currentSite || undefined"
        @save="savePlan"
        @update-item="updateItem"
        @delete-item="deleteItem"
        @update-plan="savePlan"
      />
    </div>

    <div
      v-if="shareLink"
      class="fixed bottom-4 right-4 bg-green-100 border border-green-400 text-green-800 px-4 py-3 rounded shadow-lg"
    >
      <p class="font-bold mb-2">Share Link Generated!</p>
      <p class="text-sm mb-2">{{ shareUrlValue }}</p>
      <button @click="copyToClipboard" class="btn-primary text-sm">Copy Link</button>
    </div>

    <div
      v-if="error"
      class="fixed bottom-4 left-4 bg-red-100 border border-red-400 text-red-800 px-4 py-3 rounded shadow-lg"
    >
      {{ error }}
    </div>

    <div
      v-if="success"
      class="fixed bottom-4 left-4 bg-green-100 border border-green-400 text-green-800 px-4 py-3 rounded shadow-lg"
    >
      {{ success }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePlansStore } from '@/stores/plans'
import { useSitesStore } from '@/stores/sites'
import MapEditor from '@/components/MapEditor.vue'
import type { Plan, PlanJson, Site } from '@/lib/types'

const route = useRoute()
const router = useRouter()
const plansStore = usePlansStore()
const sitesStore = useSitesStore()

interface MapEditorExposed {
  serializePlan(): PlanJson
}

const mapEditor = ref<(InstanceType<typeof MapEditor> & MapEditorExposed) | null>(null)
const currentPlan = ref<Plan | null>(null)
const currentSite = ref<Site | null>(null)
const loading = ref(false)
const error = ref('')
const success = ref('')
const shareLink = ref('')

const planId = (route.params.planId as string) || ''
const siteId = (route.params.siteId as string) || ''

const shareUrlValue = computed(() => {
  if (!shareLink.value) return ''
  return `${import.meta.env.VITE_SHARE_BASE_URL}/share/${shareLink.value}`
})

onMounted(async () => {
  loading.value = true
  try {
    currentPlan.value = await plansStore.fetchPlanById(planId)
    // Also fetch the site to get its coordinates
    if (siteId) {
      currentSite.value = await sitesStore.fetchSiteById(siteId)
    }
  } catch {
    error.value = 'Failed to load plan'
  } finally {
    loading.value = false
  }
})

async function savePlan(): Promise<void> {
  if (!mapEditor.value || !currentPlan.value) return

  console.log('📤 SAVE PLAN: Starting save operation')
  loading.value = true
  error.value = ''
  success.value = ''

  try {
    console.log('📤 SAVE PLAN: Calling serializePlan()')
    const planJson = mapEditor.value.serializePlan() as PlanJson
    console.log('📤 SAVE PLAN: Serialized to:', JSON.stringify(planJson))

    console.log('📤 SAVE PLAN: Calling plansStore.savePlan()')
    const result = await plansStore.savePlan(planId, {
      plan_json: planJson,
    })

    console.log('📤 SAVE PLAN: Got result from store:', result ? 'YES' : 'NO')

    if (result) {
      console.log('📤 SAVE PLAN: Updating currentPlan.value (this will re-render MapEditor)')
      currentPlan.value = result
      success.value = '✓ Plan saved successfully!'
      // Auto-hide after 3 seconds
      setTimeout(() => {
        success.value = ''
      }, 3000)
    } else if (plansStore.error) {
      error.value = `Save failed: ${plansStore.error}`
      console.error('❌ Save error:', plansStore.error)
    } else {
      error.value = 'Failed to save plan'
    }
  } catch (e: unknown) {
    const errorMsg = e instanceof Error ? e.message : 'Failed to save plan'
    error.value = errorMsg
    console.error('❌ Exception:', errorMsg, e)
  } finally {
    loading.value = false
  }
}

async function generateShareLink(): Promise<void> {
  loading.value = true
  error.value = ''

  try {
    const existingToken = await plansStore.fetchShareLink(planId)
    if (existingToken) {
      shareLink.value = existingToken
    } else {
      const token = await plansStore.createShareLink(planId)
      if (token) {
        shareLink.value = token
      }
    }
  } catch (e: unknown) {
    error.value = e instanceof Error ? e.message : 'Failed to generate share link'
  } finally {
    loading.value = false
  }
}

function copyToClipboard(): void {
  const url = shareUrlValue.value
  if (url) {
    navigator.clipboard.writeText(url).catch(() => {
      alert('Failed to copy. Share URL: ' + url)
    })
    alert('Share link copied to clipboard!')
  }
}

function goBack(): void {
  router.push('/sites')
}

function updateItem(): void {
  // Item updates are handled in the map editor
}

function deleteItem(): void {
  // Item deletion is handled in the map editor
}
</script>
