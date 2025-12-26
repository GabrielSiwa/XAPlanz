<template>
  <div class="absolute bottom-4 right-4 z-[9999] flex flex-col gap-1 pointer-events-auto">
    <!-- Zoom Controls -->
    <div class="flex flex-col gap-0 bg-white rounded shadow-lg overflow-hidden">
      <button
        @click="onZoomIn"
        class="px-3 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 transition"
        title="Zoom in"
      >
        +
      </button>
      <div class="border-t border-gray-200"></div>
      <button
        @click="onZoomOut"
        class="px-3 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 transition"
        title="Zoom out"
      >
        −
      </button>
    </div>

    <!-- Tile Layer Switcher -->
    <div class="flex flex-col gap-0 bg-white rounded shadow-lg overflow-hidden">
      <button
        @click="onSwitchLayer('light')"
        :class="[
          'px-3 py-2 text-sm font-medium transition',
          tileLayerMode === 'light'
            ? 'bg-blue-500 text-white'
            : 'bg-white text-gray-600 hover:bg-gray-100',
        ]"
        title="Light map view"
      >
        ☀️
      </button>
      <div class="border-t border-gray-200"></div>
      <button
        @click="onSwitchLayer('satellite')"
        :class="[
          'px-3 py-2 text-sm font-medium transition',
          tileLayerMode === 'satellite'
            ? 'bg-blue-500 text-white'
            : 'bg-white text-gray-600 hover:bg-gray-100',
        ]"
        title="Satellite view"
      >
        🛰️
      </button>
    </div>

    <!-- Save Button -->
    <button
      @click="onSave"
      class="px-3 py-2 bg-white text-gray-700 rounded shadow-lg hover:bg-gray-100 font-medium text-sm"
      title="Save plan"
    >
      💾
    </button>

    <!-- Panel Toggle -->
    <button
      @click="onTogglePanel"
      class="px-3 py-2 bg-white text-gray-700 rounded shadow-lg hover:bg-gray-100 font-medium text-sm"
      :title="isPanelOpen ? 'Hide panel' : 'Show panel'"
    >
      {{ isPanelOpen ? '▶️' : '◀️' }}
    </button>

    <!-- History Controls -->
    <div class="flex flex-col gap-0 bg-white rounded shadow-lg overflow-hidden">
      <button
        @click="onUndo"
        class="px-4 py-2 bg-white text-gray-700 rounded shadow-lg hover:bg-gray-100 font-medium text-sm"
        title="Undo"
      >
        ↶ Undo
      </button>
      <div class="border-t border-gray-200"></div>
      <button
        @click="onRedo"
        class="px-4 py-2 bg-white text-gray-700 rounded shadow-lg hover:bg-gray-100 font-medium text-sm"
        title="Redo"
      >
        ↷ Redo
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
interface Props {
  tileLayerMode: 'light' | 'satellite'
  isPanelOpen: boolean
}

interface Emits {
  (e: 'zoom-in'): void
  (e: 'zoom-out'): void
  (e: 'switch-layer', mode: 'light' | 'satellite'): void
  (e: 'save'): void
  (e: 'toggle-panel'): void
  (e: 'undo'): void
  (e: 'redo'): void
}

defineProps<Props>()
const emit = defineEmits<Emits>()

const onZoomIn = () => emit('zoom-in')
const onZoomOut = () => emit('zoom-out')
const onSwitchLayer = (mode: 'light' | 'satellite') => emit('switch-layer', mode)
const onSave = () => emit('save')
const onTogglePanel = () => emit('toggle-panel')
const onUndo = () => emit('undo')
const onRedo = () => emit('redo')
</script>
