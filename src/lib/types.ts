// Core types for the Event Ops Planner app

export type AssetType =
  | 'traffic_crew'
  | 'supervisor'
  | 'post'
  | 'gate'
  | 'cone'
  | 'barricade'
  | 'sign'
  | 'entrance'
  | 'exit'
  | 'parking'

export type ZoneType = 'zone' | 'restricted' | 'staff_only' | 'parking_zone' | 'staging'

export type RouteType = 'flow' | 'evacuation' | 'emergency_access' | 'shuttle' | 'pedestrian_flow'

export type ItemType = AssetType | ZoneType | RouteType

// Plan item (marker, polygon, polyline)
export interface PlanItem {
  id: string
  type: ItemType
  label: string
  notes?: string
  category: 'people' | 'zones' | 'routes'
  geometry: {
    type: 'point' | 'polygon' | 'polyline'
    coordinates: number[] | number[][] | number[][][]
  }
}

// Full plan JSON structure
export interface PlanJson {
  items: PlanItem[]
  mapCenter?: [number, number]
  mapZoom?: number
}

// Database models
export interface Site {
  id: string
  name: string
  center_lat: number
  center_lng: number
  zoom: number
  created_by: string
  created_at: string
}

export interface Plan {
  id: string
  site_id: string
  title: string
  plan_json: PlanJson
  version: number
  updated_by: string
  updated_at: string
}

export interface ShareLink {
  id: string
  plan_id: string
  token: string
  is_active: boolean
  expires_at: string | null
  created_by: string
  created_at: string
}

export interface User {
  id: string
  email: string
  created_at: string
}

// Form/UI models
export interface CreateSiteInput {
  name: string
  center_lat: number
  center_lng: number
  zoom: number
}

export interface CreatePlanInput {
  site_id: string
  title: string
}

export interface UpdatePlanInput {
  title?: string
  plan_json?: PlanJson
}
