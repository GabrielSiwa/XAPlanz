<template>
  <div
    class="min-h-screen flex items-center justify-center bg-gradient-to-br from-primary-50 to-blue-100"
  >
    <div class="card w-full max-w-md">
      <h1 class="text-3xl font-bold mb-2 text-center">XAPlanz</h1>
      <p class="text-center text-gray-600 mb-8">Event Operations Planning</p>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            v-model="email"
            type="email"
            class="input"
            placeholder="you@example.com"
            required
          />
        </div>

        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">Password</label>
          <input v-model="password" type="password" class="input" placeholder="••••••••" required />
        </div>

        <div class="flex gap-2">
          <button type="submit" class="flex-1 btn-primary" :disabled="loading">
            {{ isSignUp ? 'Sign Up' : 'Log In' }}
          </button>
        </div>

        <button
          type="button"
          @click="isSignUp = !isSignUp"
          class="w-full text-center text-sm text-primary-600 hover:text-primary-700"
        >
          {{ isSignUp ? 'Already have an account? Log in' : 'Need an account? Sign up' }}
        </button>

        <p v-if="error" class="text-red-600 text-sm text-center">{{ error }}</p>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const authStore = useAuthStore()

const email = ref('')
const password = ref('')
const isSignUp = ref(false)
const loading = ref(false)
const error = ref('')

async function handleSubmit() {
  loading.value = true
  error.value = ''

  try {
    if (isSignUp.value) {
      await authStore.signup(email.value, password.value)
      // Check if email confirmation is required
      error.value = 'Sign up successful! Check your email to confirm your account.'
    } else {
      await authStore.login(email.value, password.value)
      router.push('/sites')
    }
  } catch (e: any) {
    error.value = e.message || 'An error occurred'
    // Show helpful message for email errors
    if (e.message?.includes('Email')) {
      error.value = `Email issue: ${e.message}`
    }
  } finally {
    loading.value = false
  }
}
</script>
