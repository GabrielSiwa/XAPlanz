import { ref, computed } from 'vue'
import type L from 'leaflet'
import type { PlanItem } from '@/lib/types'

// Shared map instance
let mapInstance: L.Map | null = null

export function useMapEditor() {
  const map = computed(() => mapInstance)

  const setMap = (leafletMap: L.Map) => {
    mapInstance = leafletMap
  }

  const getMap = (): L.Map => {
    if (!mapInstance) throw new Error('Map not initialized')
    return mapInstance
  }

  return {
    map,
    setMap,
    getMap,
  }
}

// Shared state for map editor
export const planItems = ref<PlanItem[]>([])
export const selectedItem = ref<PlanItem | null>(null)
export const placingType = ref<string | null>(null)
export const drawingMode = ref<'zone' | 'barricade_line' | 'flow' | null>(null)
export const isDrawing = ref(false)
export const currentDrawing = ref<Array<[number, number]>>([])
export const toasts = ref<
  Array<{ id: string; message: string; type: 'success' | 'error' | 'info' }>
>([])

// Map element references
export const markers = ref<Map<string, L.Marker>>(new Map())
export const polylines = ref<Map<string, L.Polyline>>(new Map())
export const polygons = ref<Map<string, L.Polygon>>(new Map())
export const arrowMarkers = ref<Map<string, L.Marker[]>>(new Map())
export const labelMarkers = ref<Map<string, L.Marker>>(new Map())
export const vertices = ref<Map<string, L.CircleMarker[]>>(new Map())

// History state
export const history = ref<PlanItem[][]>([])
export const historyIndex = ref(-1)

export function showToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
  const id = Date.now().toString()
  toasts.value.push({ id, message, type })
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }, 3000)
}

export function clearAllMapElements() {
  const map = mapInstance
  if (!map) return

  // Clear all markers
  markers.value.forEach((marker) => map.removeLayer(marker as unknown as L.Layer))
  markers.value.clear()

  // Clear all polylines
  polylines.value.forEach((polyline) => map.removeLayer(polyline as unknown as L.Layer))
  polylines.value.clear()

  // Clear all polygons
  polygons.value.forEach((polygon) => map.removeLayer(polygon as unknown as L.Layer))
  polygons.value.clear()

  // Clear all arrows
  arrowMarkers.value.forEach((arrows) => {
    arrows.forEach((arrow) => map.removeLayer(arrow as unknown as L.Layer))
  })
  arrowMarkers.value.clear()

  // Clear all labels
  labelMarkers.value.forEach((label) => map.removeLayer(label as unknown as L.Layer))
  labelMarkers.value.clear()

  // Clear all vertices
  vertices.value.forEach((verts) => {
    verts.forEach((vert) => map.removeLayer(vert as unknown as L.Layer))
  })
  vertices.value.clear()
}

export function addToHistory(items: PlanItem[]) {
  // Remove any future history if we've undone and are making new changes
  if (historyIndex.value < history.value.length - 1) {
    history.value = history.value.slice(0, historyIndex.value + 1)
  }

  history.value.push(JSON.parse(JSON.stringify(items)))
  historyIndex.value = history.value.length - 1

  // Limit history to last 50 states
  if (history.value.length > 50) {
    history.value.shift()
    historyIndex.value = Math.max(0, historyIndex.value - 1)
  }
}

export function undo() {
  if (historyIndex.value > 0) {
    historyIndex.value--
    planItems.value = JSON.parse(JSON.stringify(history.value[historyIndex.value]))
  }
}

export function redo() {
  if (historyIndex.value < history.value.length - 1) {
    historyIndex.value++
    planItems.value = JSON.parse(JSON.stringify(history.value[historyIndex.value]))
  }
}
