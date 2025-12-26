import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'
import type { Site, CreateSiteInput } from '@/lib/types'

export const useSitesStore = defineStore('sites', () => {
  const sites = ref<Site[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchSites() {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('sites')
        .select('*')
        .order('created_at', { ascending: false })

      if (err) throw err
      sites.value = data || []
    } catch (e: any) {
      error.value = e.message
    } finally {
      loading.value = false
    }
  }

  async function fetchSiteById(id: string): Promise<Site | null> {
    try {
      const { data, error: err } = await supabase.from('sites').select('*').eq('id', id).single()

      if (err) throw err
      return data
    } catch (e: any) {
      error.value = e.message
      return null
    }
  }

  async function createSite(input: CreateSiteInput): Promise<Site | null> {
    loading.value = true
    error.value = null
    try {
      // Get current user
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError || !userData.user) {
        throw new Error('You must be logged in to create a site')
      }

      const { data, error: err } = await supabase
        .from('sites')
        .insert([
          {
            name: input.name,
            center_lat: input.center_lat,
            center_lng: input.center_lng,
            zoom: input.zoom,
            created_by: userData.user.id,
          },
        ])
        .select()
        .single()

      if (err) throw err
      sites.value.unshift(data)
      return data
    } catch (e: any) {
      error.value = e.message
      return null
    } finally {
      loading.value = false
    }
  }

  async function updateSite(id: string, updates: Partial<CreateSiteInput>): Promise<Site | null> {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('sites')
        .update(updates)
        .eq('id', id)
        .select()
        .single()

      if (err) throw err
      const idx = sites.value.findIndex((s) => s.id === id)
      if (idx >= 0) sites.value[idx] = data
      return data
    } catch (e: any) {
      error.value = e.message
      return null
    } finally {
      loading.value = false
    }
  }

  async function deleteSite(id: string): Promise<boolean> {
    loading.value = true
    error.value = null
    try {
      const { error: err } = await supabase.from('sites').delete().eq('id', id)

      if (err) throw err
      sites.value = sites.value.filter((s) => s.id !== id)
      return true
    } catch (e: any) {
      error.value = e.message
      return false
    } finally {
      loading.value = false
    }
  }

  return {
    sites,
    loading,
    error,
    fetchSites,
    fetchSiteById,
    createSite,
    updateSite,
    deleteSite,
  }
})
