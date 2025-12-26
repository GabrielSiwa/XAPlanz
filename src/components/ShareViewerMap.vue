<!-- eslint-disable-next-line -->
<template>
  <div class="flex h-full gap-4 p-4 bg-gray-100">
    <!-- Map -->
    <div class="flex-1 flex flex-col rounded-lg overflow-hidden bg-white shadow">
      <div class="flex-1" ref="mapContainer"></div>
    </div>

    <!-- Info Panel -->
    <div class="w-64 bg-white rounded-lg shadow overflow-y-auto">
      <div class="p-4 border-b sticky top-0 bg-white">
        <h3 class="font-bold text-lg">{{ plan.title }}</h3>
        <p class="text-xs text-gray-500">Version {{ plan.version }}</p>
      </div>

      <div class="p-4 space-y-4">
        <div>
          <h4 class="font-bold mb-2 text-sm">Plan Details</h4>
          <p class="text-xs text-gray-600 mb-2">
            Last updated: {{ new Date(plan.updated_at).toLocaleString() }}
          </p>
        </div>

        <div>
          <h4 class="font-bold mb-2 text-sm">Layers</h4>
          <div class="space-y-1 text-xs text-gray-600">
            <p>📍 {{ peopleCount }} People/Assets</p>
            <p>📦 {{ zoneCount }} Zones</p>
            <p>🛣️ {{ routeCount }} Routes</p>
          </div>
        </div>

        <div>
          <h4 class="font-bold mb-2 text-sm">Legend</h4>
          <div class="space-y-1 text-xs">
            <p><span class="inline-block w-3 h-3 bg-blue-400 mr-2"></span>People/Assets</p>
            <p><span class="inline-block w-3 h-3 bg-green-500 mr-2"></span>Zones</p>
            <p><span class="inline-block w-3 h-3 bg-red-600 mr-2"></span>Routes</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Plan } from '@/lib/types'

const props = defineProps({
  plan: {
    type: Object as () => Plan,
    required: true,
  },
})

const mapContainer = ref<HTMLElement>()

const peopleCount = computed(
  () => props.plan.plan_json?.items?.filter((i) => i.category === 'people').length || 0,
)
const zoneCount = computed(
  () => props.plan.plan_json?.items?.filter((i) => i.category === 'zones').length || 0,
)
const routeCount = computed(
  () => props.plan.plan_json?.items?.filter((i) => i.category === 'routes').length || 0,
)

onMounted(() => {
  initializeMap()
})

function initializeMap() {
  if (!mapContainer.value) return

  const center: [number, number] = [
    props.plan.plan_json?.mapCenter?.[0] || 40.7128,
    props.plan.plan_json?.mapCenter?.[1] || -74.006,
  ]
  const zoom = props.plan.plan_json?.mapZoom || 12

  const map = L.map(mapContainer.value).setView(center, zoom)

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map)

  const markersLayer = L.featureGroup().addTo(map)
  const zonesLayer = L.featureGroup().addTo(map)
  const routesLayer = L.featureGroup().addTo(map)

  // Load plan items
  props.plan.plan_json?.items?.forEach((item) => {
    const coords = item.geometry.coordinates
    let layer: L.Layer | null = null

    if (item.geometry.type === 'point' && Array.isArray(coords)) {
      const point = coords as [number, number]
      const [lat, lng] = point
      if (typeof lat === 'number' && typeof lng === 'number') {
        layer = L.circleMarker([lat, lng] as L.LatLngExpression, {
          radius: 8,
          fillColor: '#3b82f6',
          color: '#1e40af',
          weight: 2,
          opacity: 0.8,
          fillOpacity: 0.7,
        })
      }
    } else if (
      item.geometry.type === 'polygon' &&
      Array.isArray(coords) &&
      Array.isArray(coords[0])
    ) {
      const ringCoords = coords[0] as number[][]
      const latlngs: [number, number][] = ringCoords
        .filter((pair) => typeof pair[0] === 'number' && typeof pair[1] === 'number')
        .map((pair) => [pair[0] as number, pair[1] as number])
      layer = L.polygon(latlngs as L.LatLngExpression[], {
        color: '#22c55e',
        weight: 2,
        opacity: 0.7,
        fillOpacity: 0.3,
      })
    } else if (item.geometry.type === 'polyline' && Array.isArray(coords)) {
      const polylineCoords = coords as number[][]
      const latlngs: [number, number][] = polylineCoords
        .filter((pair) => typeof pair[0] === 'number' && typeof pair[1] === 'number')
        .map((pair) => [pair[0] as number, pair[1] as number])
      layer = L.polyline(latlngs as L.LatLngExpression[], {
        color: '#dc2626',
        weight: 3,
        opacity: 0.7,
      })
    }
    if (layer) {
      if ('bindPopup' in layer) {
        ;(layer as L.Popup & L.Layer).bindPopup(
          `<strong>${item.label}</strong><br/>${item.notes || ''}`,
        )
      }
      if (item.category === 'people') {
        markersLayer.addLayer(layer)
      } else if (item.category === 'zones') {
        zonesLayer.addLayer(layer)
      } else if (item.category === 'routes') {
        routesLayer.addLayer(layer)
      }
    }
  })

  setTimeout(() => {
    map.invalidateSize()
  }, 100)
}
</script>

<style scoped>
:deep(.leaflet-container) {
  background: white;
}
</style>
