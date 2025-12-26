<template>
  <div class="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
    <div
      v-for="toast in toasts"
      :key="toast.id"
      :class="[
        'p-4 rounded-lg shadow-lg text-white font-medium',
        toast.type === 'success'
          ? 'bg-green-500'
          : toast.type === 'error'
            ? 'bg-red-500'
            : 'bg-blue-500',
      ]"
    >
      {{ toast.message }}
    </div>
  </div>
</template>

<script setup lang="ts">
interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}

interface Props {
  toasts: Toast[]
}

defineProps<Props>()
</script>
