<template>
  <div
    :class="[
      'bg-white border-r border-gray-200 flex flex-col transition-all duration-300 overflow-hidden',
      isOpen ? 'w-72' : 'w-0',
    ]"
  >
    <!-- Header -->
    <div class="bg-orange-600 text-white p-4 font-bold whitespace-nowrap">Properties</div>

    <!-- Content -->
    <div class="flex-1 overflow-y-auto p-4 space-y-4">
      <!-- Add Asset Section -->
      <div v-if="!selectedItem" class="space-y-3">
        <h4 class="font-bold text-gray-700">Place Assets</h4>
        <div class="grid grid-cols-2 gap-2">
          <button
            @click="onStartPlacing('traffic_crew')"
            :class="[
              'p-2 rounded text-xs font-medium',
              placingType === 'traffic_crew'
                ? 'bg-red-500 text-white'
                : 'bg-gray-100 hover:bg-gray-200',
            ]"
          >
            🚦 Traffic
          </button>
          <button
            @click="onStartPlacing('sign')"
            :class="[
              'p-2 rounded text-xs font-medium',
              placingType === 'sign' ? 'bg-green-500 text-white' : 'bg-gray-100 hover:bg-gray-200',
            ]"
          >
            🪧 Sign
          </button>
        </div>
        <p v-if="placingType" class="text-sm text-blue-600 font-medium">Click map to place</p>

        <!-- Drawing Tools -->
        <hr class="my-3" />
        <h4 class="font-bold text-gray-700">Drawing Tools</h4>
        <div class="grid grid-cols-2 gap-2">
          <button
            @click="onStartDrawing('barricade_line')"
            :class="[
              'p-2 rounded text-xs font-medium',
              drawingMode === 'barricade_line'
                ? 'bg-yellow-500 text-white'
                : 'bg-gray-100 hover:bg-gray-200',
            ]"
          >
            🛑 Barricade Line
          </button>
          <button
            @click="onStartDrawing('zone')"
            :class="[
              'p-2 rounded text-xs font-medium',
              drawingMode === 'zone' ? 'bg-purple-500 text-white' : 'bg-gray-100 hover:bg-gray-200',
            ]"
          >
            🟣 Zone
          </button>
          <button
            @click="onStartDrawing('flow')"
            :class="[
              'p-2 rounded text-xs font-medium',
              drawingMode === 'flow' ? 'bg-cyan-500 text-white' : 'bg-gray-100 hover:bg-gray-200',
            ]"
          >
            ➡️ Traffic Flow
          </button>
        </div>
        <p v-if="drawingMode" class="text-sm text-purple-600 font-medium">
          Click to add points.
          {{ drawingMode === 'zone' ? 'Double-click to finish.' : 'Click finish button.' }}
        </p>
        <button
          v-if="drawingMode"
          @click="onFinishDrawing"
          class="w-full p-2 bg-gray-700 text-white rounded text-xs font-medium hover:bg-gray-800"
        >
          ✓ Finish Drawing
        </button>
      </div>

      <!-- Edit Item Section -->
      <div v-if="editingItem" class="space-y-3 border-t pt-4">
        <div class="flex items-center justify-between">
          <h4 class="font-bold text-gray-700">Edit Item</h4>
          <button
            @click="onDeselectItem"
            class="text-gray-500 hover:text-gray-700 font-bold text-lg"
            title="Back to placing assets"
          >
            ✕
          </button>
        </div>
        <div>
          <label class="text-xs font-medium text-gray-600">Label</label>
          <input v-model="editingItem.label" class="input text-sm w-full mt-1" />
        </div>
        <div>
          <label class="text-xs font-medium text-gray-600">Notes</label>
          <textarea v-model="editingItem.notes" class="input text-sm w-full mt-1 h-20" />
        </div>
        <div class="flex gap-2 pt-2">
          <button
            @click="onSaveItem"
            class="flex-1 bg-blue-600 text-white py-2 rounded font-medium"
          >
            Save
          </button>
          <button
            @click="onDeleteItem"
            class="flex-1 bg-red-600 text-white py-2 rounded font-medium"
          >
            Delete
          </button>
        </div>
      </div>

      <!-- Items List -->
      <div v-if="items.length > 0" class="border-t pt-4">
        <h4 class="font-bold text-gray-700 mb-3">Items ({{ items.length }})</h4>

        <!-- Assets Section -->
        <div
          v-if="items.some((item) => item.type === 'traffic_crew' || item.type === 'sign')"
          class="space-y-2"
        >
          <h5 class="text-xs font-bold text-gray-600 uppercase tracking-wide">Assets</h5>
          <div class="space-y-1 pl-2 border-l-2 border-red-400">
            <button
              v-for="item in items.filter((i) => i.type === 'traffic_crew' || i.type === 'sign')"
              :key="item.id"
              @click="onSelectItem(item)"
              :class="[
                'w-full text-left p-2 rounded text-xs',
                selectedItem?.id === item.id
                  ? 'bg-blue-100 border border-blue-500'
                  : 'bg-gray-100 hover:bg-gray-200',
              ]"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        <!-- Barricades Section -->
        <div v-if="items.some((item) => item.type === 'barricade')" class="space-y-2">
          <h5 class="text-xs font-bold text-gray-600 uppercase tracking-wide">Barricades</h5>
          <div class="space-y-1 pl-2 border-l-2 border-yellow-400">
            <button
              v-for="item in items.filter((i) => i.type === 'barricade')"
              :key="item.id"
              @click="onSelectItem(item)"
              :class="[
                'w-full text-left p-2 rounded text-xs',
                selectedItem?.id === item.id
                  ? 'bg-blue-100 border border-blue-500'
                  : 'bg-gray-100 hover:bg-gray-200',
              ]"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        <!-- Zones Section -->
        <div v-if="items.some((item) => item.type === 'zone')" class="space-y-2">
          <h5 class="text-xs font-bold text-gray-600 uppercase tracking-wide">Zones</h5>
          <div class="space-y-1 pl-2 border-l-2 border-purple-400">
            <button
              v-for="item in items.filter((i) => i.type === 'zone')"
              :key="item.id"
              @click="onSelectItem(item)"
              :class="[
                'w-full text-left p-2 rounded text-xs',
                selectedItem?.id === item.id
                  ? 'bg-blue-100 border border-blue-500'
                  : 'bg-gray-100 hover:bg-gray-200',
              ]"
            >
              {{ item.label }}
            </button>
          </div>
        </div>

        <!-- Traffic Flows Section -->
        <div v-if="items.some((item) => item.type === 'flow')" class="space-y-2">
          <h5 class="text-xs font-bold text-gray-600 uppercase tracking-wide">Traffic Flows</h5>
          <div class="space-y-1 pl-2 border-l-2 border-cyan-400">
            <button
              v-for="item in items.filter((i) => i.type === 'flow')"
              :key="item.id"
              @click="onSelectItem(item)"
              :class="[
                'w-full text-left p-2 rounded text-xs',
                selectedItem?.id === item.id
                  ? 'bg-blue-100 border border-blue-500'
                  : 'bg-gray-100 hover:bg-gray-200',
              ]"
            >
              {{ item.label }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { PlanItem } from '@/lib/types'

interface Props {
  isOpen: boolean
  items: PlanItem[]
  selectedItem: PlanItem | null
  placingType: string | null
  drawingMode: 'barricade_line' | 'zone' | 'flow' | null
}

interface Emits {
  (e: 'toggle-panel'): void
  (e: 'start-placing', type: string): void
  (e: 'start-drawing', mode: 'barricade_line' | 'zone' | 'flow'): void
  (e: 'finish-drawing'): void
  (e: 'select-item', item: PlanItem): void
  (e: 'deselect-item'): void
  (e: 'save-item'): void
  (e: 'delete-item'): void
}

defineProps<Props>()

const emit = defineEmits<Emits>()

// Local copy of selectedItem for two-way binding
const editingItem = ref<PlanItem | null>(null)

const onStartPlacing = (type: string) => {
  emit('start-placing', type)
}

const onStartDrawing = (mode: 'barricade_line' | 'zone' | 'flow') => {
  emit('start-drawing', mode)
}

const onFinishDrawing = () => {
  emit('finish-drawing')
}

const onSelectItem = (item: PlanItem) => {
  editingItem.value = JSON.parse(JSON.stringify(item))
  emit('select-item', item)
}

const onDeselectItem = () => {
  editingItem.value = null
  emit('deselect-item')
}

const onSaveItem = () => {
  emit('save-item')
}

const onDeleteItem = () => {
  emit('delete-item')
}
</script>

<style scoped>
.input {
  width: 100%;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  border: 1px solid #d1d5db;
  border-radius: 0.375rem;
}
</style>
