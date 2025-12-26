import { defineStore } from 'pinia'
import { ref } from 'vue'
import { supabase } from '@/lib/supabase'
import type { Plan, CreatePlanInput, UpdatePlanInput, PlanJson } from '@/lib/types'

export const usePlansStore = defineStore('plans', () => {
  const plans = ref<Plan[]>([])
  const currentPlan = ref<Plan | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  async function fetchPlansBySite(siteId: string) {
    loading.value = true
    error.value = null
    try {
      const { data, error: err } = await supabase
        .from('plans')
        .select('*')
        .eq('site_id', siteId)
        .order('updated_at', { ascending: false })

      if (err) throw err
      plans.value = data || []
    } catch (e: any) {
      error.value = e.message
    } finally {
      loading.value = false
    }
  }

  async function fetchPlanById(id: string): Promise<Plan | null> {
    try {
      const { data, error: err } = await supabase.from('plans').select('*').eq('id', id).single()

      if (err) throw err
      currentPlan.value = data
      return data
    } catch (e: any) {
      error.value = e.message
      return null
    }
  }

  async function createPlan(input: CreatePlanInput): Promise<Plan | null> {
    loading.value = true
    error.value = null
    try {
      // Get current user
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError || !userData.user) {
        throw new Error('You must be logged in to create a plan')
      }

      console.log('🔍 Creating plan for site:', input.site_id)

      // Fetch site to get its coordinates
      const { data: siteData, error: siteError } = await supabase
        .from('sites')
        .select('center_lat, center_lng, zoom')
        .eq('id', input.site_id)
        .single()

      console.log('🔍 Fetched site data:', siteData, 'Error:', siteError)

      if (siteError) {
        throw new Error('Failed to fetch site coordinates')
      }

      const emptyPlan: PlanJson = {
        items: [],
        mapCenter: [siteData.center_lat, siteData.center_lng],
        mapZoom: siteData.zoom || 18,
      }

      console.log('🔍 Creating plan with coordinates:', emptyPlan)

      const { data, error: err } = await supabase
        .from('plans')
        .insert([
          {
            site_id: input.site_id,
            title: input.title,
            plan_json: emptyPlan,
            version: 1,
            updated_by: userData.user.id,
          },
        ])
        .select()
        .single()

      console.log('🔍 Plan created:', data, 'Error:', err)

      if (err) throw err
      plans.value.unshift(data)
      return data
    } catch (e: any) {
      error.value = e.message
      console.error('❌ Create plan error:', e)
      return null
    } finally {
      loading.value = false
    }
  }

  async function savePlan(id: string, updates: UpdatePlanInput): Promise<Plan | null> {
    loading.value = true
    error.value = null
    try {
      // Get current user
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError || !userData.user) {
        throw new Error('You must be logged in to save a plan')
      }

      console.log('🔐 User authenticated:', userData.user.id)

      console.log('📤 Sending update to Supabase:', {
        id,
        updates,
        updated_by: userData.user.id,
      })

      const { data, error: err } = await supabase
        .from('plans')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
          updated_by: userData.user.id,
        })
        .eq('id', id)
        .select()
        .single()

      if (err) {
        console.error('❌ Supabase error:', err)
        throw err
      }

      console.log('✅ Update successful:', data)
      currentPlan.value = data
      const idx = plans.value.findIndex((p) => p.id === id)
      if (idx >= 0) plans.value[idx] = data
      return data
    } catch (e: any) {
      error.value = e.message
      console.error('❌ Save plan error:', e.message, e)
      return null
    } finally {
      loading.value = false
    }
  }

  async function deletePlan(id: string): Promise<boolean> {
    loading.value = true
    error.value = null
    try {
      const { error: err } = await supabase.from('plans').delete().eq('id', id)

      if (err) throw err
      plans.value = plans.value.filter((p) => p.id !== id)
      if (currentPlan.value?.id === id) currentPlan.value = null
      return true
    } catch (e: any) {
      error.value = e.message
      return false
    } finally {
      loading.value = false
    }
  }

  async function fetchShareLink(planId: string) {
    try {
      const { data, error: err } = await supabase
        .from('share_links')
        .select('token')
        .eq('plan_id', planId)
        .eq('is_active', true)
        .single()

      if (err && err.code !== 'PGRST116') throw err // PGRST116 = no rows
      return data?.token || null
    } catch (e: any) {
      error.value = e.message
      return null
    }
  }

  async function createShareLink(planId: string): Promise<string | null> {
    try {
      // Get current user
      const { data: userData, error: userError } = await supabase.auth.getUser()
      if (userError || !userData.user) {
        throw new Error('You must be logged in to create a share link')
      }

      const token = generateToken()

      const { data, error: err } = await supabase
        .from('share_links')
        .insert([
          {
            plan_id: planId,
            token,
            is_active: true,
            created_by: userData.user.id,
          },
        ])
        .select()
        .single()

      if (err) throw err
      return token
    } catch (e: any) {
      error.value = e.message
      return null
    }
  }

  async function getPlanByShareToken(token: string): Promise<Plan | null> {
    try {
      // First, verify the share link is valid
      const { data: shareData, error: shareErr } = await supabase
        .from('share_links')
        .select('plan_id')
        .eq('token', token)
        .eq('is_active', true)
        .single()

      if (shareErr) {
        if (shareErr.code === 'PGRST116') {
          error.value = 'Share link not found or expired'
          return null
        }
        throw shareErr
      }

      // Then fetch the plan
      const { data, error: planErr } = await supabase
        .from('plans')
        .select('*')
        .eq('id', shareData.plan_id)
        .single()

      if (planErr) throw planErr
      return data
    } catch (e: any) {
      error.value = e.message
      return null
    }
  }

  function generateToken(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
  }

  return {
    plans,
    currentPlan,
    loading,
    error,
    fetchPlansBySite,
    fetchPlanById,
    createPlan,
    savePlan,
    deletePlan,
    fetchShareLink,
    createShareLink,
    getPlanByShareToken,
  }
})
