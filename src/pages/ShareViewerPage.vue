<template>
  <div class="min-h-screen bg-gray-100 flex flex-col">
    <nav class="bg-white shadow">
      <div class="max-w-full mx-auto px-4 py-4">
        <h1 class="text-2xl font-bold text-primary-600">XAPlanz - Share Viewer</h1>
      </div>
    </nav>

    <div v-if="loading" class="flex-1 flex items-center justify-center">
      <p>Loading shared plan...</p>
    </div>

    <div v-else-if="error" class="flex-1 flex items-center justify-center">
      <div class="card bg-red-50 border border-red-200">
        <p class="text-red-800 font-bold mb-2">Error</p>
        <p class="text-red-700">{{ error }}</p>
      </div>
    </div>

    <div v-else-if="plan" class="flex-1 overflow-hidden">
      <ShareViewerMap :plan="plan" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { usePlansStore } from '@/stores/plans'
import ShareViewerMap from '@/components/ShareViewerMap.vue'
import type { Plan } from '@/lib/types'

const route = useRoute()
const plansStore = usePlansStore()

const plan = ref<Plan | null>(null)
const loading = ref(true)
const error = ref('')

const token = route.params.token as string

onMounted(async () => {
  try {
    plan.value = await plansStore.getPlanByShareToken(token)
    if (!plan.value) {
      error.value = 'Plan not found or share link is invalid'
    }
  } catch (e: any) {
    error.value = e.message || 'Failed to load plan'
  } finally {
    loading.value = false
  }
})
</script>
