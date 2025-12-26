<!-- eslint-disable-next-line -->
<template>
  <div class="w-full bg-gray-100 relative flex h-screen flex-row">
    <!-- Toast Notifications -->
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

    <!-- Properties Panel (Left Side) -->
    <div
      :class="[
        'bg-white border-r border-gray-200 flex flex-col transition-all duration-300 overflow-hidden',
        isPanelOpen ? 'w-72' : 'w-0',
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
              @click.stop="startPlacing('traffic_crew')"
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
              @click.stop="startPlacing('sign')"
              :class="[
                'p-2 rounded text-xs font-medium',
                placingType === 'sign'
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-100 hover:bg-gray-200',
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
              @click.stop="startDrawing('barricade_line')"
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
              @click.stop="startDrawing('zone')"
              :class="[
                'p-2 rounded text-xs font-medium',
                drawingMode === 'zone'
                  ? 'bg-purple-500 text-white'
                  : 'bg-gray-100 hover:bg-gray-200',
              ]"
            >
              🟣 Zone
            </button>
            <button
              @click.stop="startDrawing('flow')"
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
            @click="finishDrawing"
            class="w-full p-2 bg-gray-700 text-white rounded text-xs font-medium hover:bg-gray-800"
          >
            ✓ Finish Drawing
          </button>
        </div>

        <!-- Edit Item Section -->
        <div v-if="selectedItem" class="space-y-3 border-t pt-4">
          <div class="flex items-center justify-between">
            <h4 class="font-bold text-gray-700">Edit Item</h4>
            <button
              @click="selectedItem = null"
              class="text-gray-500 hover:text-gray-700 font-bold text-lg"
              title="Back to placing assets"
            >
              ✕
            </button>
          </div>
          <div>
            <label class="text-xs font-medium text-gray-600">Label</label>
            <input v-model="selectedItem.label" class="input text-sm w-full mt-1" />
          </div>
          <div>
            <label class="text-xs font-medium text-gray-600">Notes</label>
            <textarea v-model="selectedItem.notes" class="input text-sm w-full mt-1 h-20" />
          </div>
          <div class="flex gap-2 pt-2">
            <button
              @click="saveItem"
              class="flex-1 bg-blue-600 text-white py-2 rounded font-medium"
            >
              Save
            </button>
            <button
              @click="deleteItem"
              class="flex-1 bg-red-600 text-white py-2 rounded font-medium"
            >
              Delete
            </button>
          </div>
        </div>

        <!-- Items List -->
        <div v-if="planItems.length > 0" class="border-t pt-4">
          <h4 class="font-bold text-gray-700 mb-3">Items ({{ planItems.length }})</h4>
          <div class="space-y-4">
            <!-- Assets Section -->
            <div v-if="planItems.some((item) => item.geometry.type === 'point')" class="space-y-2">
              <h5 class="text-xs font-bold text-gray-600 uppercase tracking-wide">Assets</h5>
              <div class="space-y-1 pl-2 border-l-2 border-blue-400">
                <button
                  v-for="item in planItems.filter((i) => i.geometry.type === 'point')"
                  :key="item.id"
                  @click="selectItem(item)"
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
            <div v-if="planItems.some((item) => item.type === 'barricade')" class="space-y-2">
              <h5 class="text-xs font-bold text-gray-600 uppercase tracking-wide">Barricades</h5>
              <div class="space-y-1 pl-2 border-l-2 border-red-400">
                <button
                  v-for="item in planItems.filter((i) => i.type === 'barricade')"
                  :key="item.id"
                  @click="selectItem(item)"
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
            <div v-if="planItems.some((item) => item.type === 'zone')" class="space-y-2">
              <h5 class="text-xs font-bold text-gray-600 uppercase tracking-wide">Zones</h5>
              <div class="space-y-1 pl-2 border-l-2 border-purple-400">
                <button
                  v-for="item in planItems.filter((i) => i.type === 'zone')"
                  :key="item.id"
                  @click="selectItem(item)"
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
            <div v-if="planItems.some((item) => item.type === 'flow')" class="space-y-2">
              <h5 class="text-xs font-bold text-gray-600 uppercase tracking-wide">Traffic Flows</h5>
              <div class="space-y-1 pl-2 border-l-2 border-cyan-400">
                <button
                  v-for="item in planItems.filter((i) => i.type === 'flow')"
                  :key="item.id"
                  @click="selectItem(item)"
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
    </div>

    <!-- Main Content -->
    <div class="flex-1 flex flex-col relative">
      <!-- Map -->
      <div class="flex-1 w-full overflow-hidden relative" ref="mapContainer"></div>

      <!-- Bottom Right Controls (Zoom + Actions) -->
      <div class="absolute bottom-4 right-4 z-[9999] flex flex-col gap-1 pointer-events-auto">
        <!-- Zoom Controls -->
        <div class="flex flex-col gap-0 bg-white rounded shadow-lg overflow-hidden">
          <button
            @click="zoomIn"
            class="px-3 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 transition"
            title="Zoom in"
          >
            +
          </button>
          <div class="border-t border-gray-200"></div>
          <button
            @click="zoomOut"
            class="px-3 py-2 text-sm font-bold text-gray-700 hover:bg-gray-100 transition"
            title="Zoom out"
          >
            −
          </button>
        </div>

        <!-- Tile Layer Switcher -->
        <div class="flex flex-col gap-0 bg-white rounded shadow-lg overflow-hidden">
          <button
            @click="switchTileLayer('light')"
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
            @click="switchTileLayer('satellite')"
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
          @click="savePlan"
          class="px-3 py-2 bg-white text-gray-700 rounded shadow-lg hover:bg-gray-100 font-medium text-sm"
          title="Save plan"
        >
          💾
        </button>

        <!-- Panel Toggle -->
        <button
          @click="togglePanel"
          class="px-3 py-2 bg-white text-gray-700 rounded shadow-lg hover:bg-gray-100"
          title="Toggle panel"
        >
          {{ isPanelOpen ? '◀' : '▶' }}
        </button>
      </div>

      <!-- Center Controls (Undo/Redo) (Outside map for proper z-index) -->
      <div
        class="absolute top-12 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-[9999] flex gap-2 pointer-events-auto"
      >
        <button
          @click="undo"
          class="px-4 py-2 bg-white text-gray-700 rounded shadow-lg hover:bg-gray-100 font-medium"
          title="Undo"
        >
          ↶ Undo
        </button>
        <button
          @click="redo"
          class="px-4 py-2 bg-white text-gray-700 rounded shadow-lg hover:bg-gray-100 font-medium"
          title="Redo"
        >
          ↷ Redo
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import 'leaflet-rotatedmarker'
import type { PlanItem } from '@/lib/types'
import { useSitesStore } from '@/stores/sites'

const props = defineProps({
  plan: {
    type: Object,
    required: true,
  },
  site: {
    type: Object,
    required: false,
  },
})

const emit = defineEmits(['update-plan'])

const mapContainer = ref<HTMLElement>()
let map: L.Map
const markers: Map<string, L.Marker> = new Map()

const planItems = ref<PlanItem[]>([])
const selectedItem = ref<PlanItem | null>(null)
const placingType = ref<string | null>(null)
const isPanelOpen = ref(true)
const tileLayerMode = ref<'light' | 'satellite'>('satellite')
let currentTileLayer: L.TileLayer | null = null

// Drawing mode for lines and zones
const drawingMode = ref<'barricade_line' | 'zone' | 'flow' | null>(null)
const drawingPoints = ref<[number, number][]>([])
const drawnItems = ref<L.Polyline | L.Polygon | null>(null)
const drawingPointMarkers = ref<L.CircleMarker[]>([])
const labelMarkers = ref<Map<string, L.Marker>>(new Map())
const arrowMarkers = ref<Map<string, L.Marker[]>>(new Map())
let editingPolyline: L.Polyline | L.Polygon | null = null

// History for undo/redo
const history = ref<PlanItem[][]>([])
const historyIndex = ref(-1)

interface Toast {
  id: string
  message: string
  type: 'success' | 'error' | 'info'
}
const toasts = ref<Toast[]>([])

function showToast(msg: string, type: 'success' | 'error' | 'info' = 'info') {
  const id = Math.random().toString(36).substr(2, 9)
  toasts.value.push({ id, message: msg, type })
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }, 3000)
}

function calculateBoundsFromCenter(center: [number, number], radiusKm: number) {
  const earthRadiusKm = 6371
  const latDelta = (radiusKm / earthRadiusKm) * (180 / Math.PI)
  const lngDelta = latDelta / Math.cos((center[0] * Math.PI) / 180)

  return [
    [center[0] - latDelta, center[1] - lngDelta],
    [center[0] + latDelta, center[1] + lngDelta],
  ] as L.LatLngBoundsExpression
}

function setupTileLayer(mode: 'light' | 'satellite') {
  if (currentTileLayer) {
    map.removeLayer(currentTileLayer)
  }

  let tileLayer: L.TileLayer

  if (mode === 'light') {
    // Light OpenStreetMap
    tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
    })
  } else {
    // Satellite - Esri World Imagery
    tileLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: '© Esri, DigitalGlobe, Earthstar Geographics',
        maxZoom: 20,
      },
    )
  }

  tileLayer.addTo(map)
  currentTileLayer = tileLayer
  tileLayerMode.value = mode

  // Setup tile caching for new layer
  tileLayer.on('tileload', () => {
    // Cache logic here if needed
  })
}

function switchTileLayer(mode: 'light' | 'satellite') {
  setupTileLayer(mode)
}

onMounted(async () => {
  // Load existing items
  if (props.plan?.plan_json?.items) {
    planItems.value = JSON.parse(JSON.stringify(props.plan.plan_json.items))
  }

  let site = props.site

  // If site not passed, fetch it from the store
  if (!site && props.plan?.site_id) {
    const sitesStore = useSitesStore()
    const fetchedSite = await sitesStore.fetchSiteById(props.plan.site_id)
    if (fetchedSite) {
      site = fetchedSite
    }
  }

  // Initialize map - use saved coordinates first, then site coordinates
  let center: [number, number] = [51.0447, -114.0719] // Default Calgary fallback

  if (props.plan?.plan_json?.mapCenter && props.plan?.plan_json?.mapZoom) {
    // Load previously saved coordinates and zoom
    center = props.plan.plan_json.mapCenter
  } else if (site?.center_lat && site?.center_lng) {
    // Use site coordinates if available
    center = [site.center_lat, site.center_lng]
  }

  map = L.map(mapContainer.value!, {
    zoomControl: false,
  }).setView(center, 20)

  // Set max bounds to 2km radius around center point
  const bounds = calculateBoundsFromCenter(center, 2)
  map.setMaxBounds(bounds)
  map.fitBounds(bounds)
  map.setZoom(17.1)

  // Setup initial tile layer
  setupTileLayer('satellite')

  // Initialize IndexedDB for tile snapshot caching
  const dbName = 'xaplanz_map_tiles'
  let db: IDBDatabase | null = null

  const initDB = async () => {
    return new Promise<IDBDatabase>((resolve) => {
      const request = indexedDB.open(dbName, 1)
      request.onsuccess = () => {
        db = request.result
        if (!db.objectStoreNames.contains('tiles')) {
          db.close()
          const upgradeRequest = indexedDB.open(dbName, 2)
          upgradeRequest.onupgradeneeded = () => {
            upgradeRequest.result.createObjectStore('tiles')
          }
          upgradeRequest.onsuccess = () => {
            resolve(upgradeRequest.result)
          }
        } else {
          resolve(db)
        }
      }
      request.onupgradeneeded = () => {
        request.result.createObjectStore('tiles')
      }
    })
  }

  initDB().then((database) => {
    db = database
  })

  // Cache tiles as they load from network
  currentTileLayer?.on('tileload', (e: L.TileEvent) => {
    if (e.tile && e.tile.src && db) {
      try {
        const img = e.tile as HTMLImageElement
        const canvas = document.createElement('canvas')
        canvas.width = img.width
        canvas.height = img.height
        const ctx = canvas.getContext('2d')
        if (ctx) {
          ctx.drawImage(img, 0, 0)
          canvas.toBlob((blob) => {
            if (blob && db) {
              const tx = db.transaction(['tiles'], 'readwrite')
              tx.objectStore('tiles').put(blob, img.src)
            }
          })
        }
      } catch {
        // Silently fail, network tiles will still work
      }
    }
  })

  // Load items on map
  planItems.value.forEach((item) => renderItem(item))

  // Initialize history with current state
  saveHistory()

  // Map click handler
  map.on('click', (e: L.LeafletMouseEvent) => {
    if (drawingMode.value) {
      const { lat, lng } = e.latlng
      drawingPoints.value.push([lng, lat])

      // Add point marker
      const pointMarker = L.circleMarker([lat, lng], {
        radius: 6,
        color: '#333',
        weight: 2,
        opacity: 1,
        fill: true,
        fillColor: '#fff',
        fillOpacity: 0.8,
      })
        .bindPopup(`Point ${drawingPoints.value.length}`)
        .addTo(map)
      drawingPointMarkers.value.push(pointMarker)

      // Render live preview of line/polygon
      if (drawnItems.value) {
        map.removeLayer(drawnItems.value as unknown as L.Layer)
      }

      if (drawingMode.value === 'barricade_line') {
        drawnItems.value = L.polyline(
          drawingPoints.value.map(([lng, lat]) => [lat, lng]),
          {
            color: '#ef4444',
            weight: 3,
            opacity: 0.7,
          },
        ).addTo(map)
      } else if (drawingMode.value === 'zone') {
        drawnItems.value = L.polygon(
          drawingPoints.value.map(([lng, lat]) => [lat, lng]),
          {
            color: '#8b5cf6',
            weight: 2,
            opacity: 0.5,
            fillOpacity: 0.2,
          },
        ).addTo(map)
      } else if (drawingMode.value === 'flow') {
        drawnItems.value = L.polyline(
          drawingPoints.value.map(([lng, lat]) => [lat, lng]),
          {
            color: '#FFA500',
            weight: 12,
            opacity: 0.9,
          },
        ).addTo(map)
      }

      showToast(`Point ${drawingPoints.value.length} added`)
      return
    }

    if (!placingType.value) {
      return
    }

    const { lat, lng } = e.latlng
    const newItem: PlanItem = {
      id: Math.random().toString(36).substr(2, 9),
      type: placingType.value as PlanItem['type'],
      label: getUniqueLabel(placingType.value),
      category: 'people',
      geometry: {
        type: 'point',
        coordinates: [lng, lat],
      },
    }

    planItems.value.push(newItem)
    addMarker(newItem)
    placingType.value = null
    saveHistory()
    showToast(`✓ ${newItem.label} placed`)
  })
})

function calculatePolygonCenter(coords: L.LatLngExpression[]): L.LatLng {
  let sumLat = 0
  let sumLng = 0
  coords.forEach((coord) => {
    const latLng = Array.isArray(coord) ? { lat: coord[0], lng: coord[1] } : (coord as L.LatLng)
    sumLat += latLng.lat
    sumLng += latLng.lng
  })
  return L.latLng(sumLat / coords.length, sumLng / coords.length)
}

function addLabelToZone(item: PlanItem) {
  // Remove existing label if it exists
  const existingLabel = labelMarkers.value.get(item.id)
  if (existingLabel) {
    map.removeLayer(existingLabel as unknown as L.Layer)
  }

  // Calculate center of polygon
  const coords = (item.geometry.coordinates as [number, number][]).map(
    ([lng, lat]) => [lat, lng] as L.LatLngExpression,
  )
  const center = calculatePolygonCenter(coords)

  // Create label marker with custom icon
  const labelIcon = L.divIcon({
    html: `<div style="
      background: rgba(255, 255, 255, 0.95);
      padding: 4px 8px;
      border-radius: 4px;
      border: 2px solid #8b5cf6;
      font-weight: bold;
      font-size: 12px;
      color: #333;
      text-align: center;
      white-space: nowrap;
      max-width: 150px;
      overflow: hidden;
      text-overflow: ellipsis;
    ">${item.label}</div>`,
    className: 'zone-label',
    iconSize: [150, 32],
    iconAnchor: [75, 16],
  })

  const labelMarker = L.marker(center, { icon: labelIcon }).addTo(map)

  labelMarkers.value.set(item.id, labelMarker)
}

function addArrowsToPolyline(coords: L.LatLngExpression[], itemId?: string) {
  // Remove old arrows if this item already has them
  if (itemId && arrowMarkers.value.has(itemId)) {
    arrowMarkers.value.get(itemId)?.forEach((arrow) => {
      try {
        map.removeLayer(arrow as unknown as L.Layer)
      } catch {
        // Ignore
      }
    })
    arrowMarkers.value.delete(itemId)
  }

  // Add arrow icons at evenly spaced intervals along the polyline
  if (coords.length < 2) return

  const numArrows = Math.max(10, Math.floor(coords.length))
  const step = Math.max(1, Math.floor((coords.length - 1) / numArrows))
  const arrows: L.Marker[] = []

  for (let i = 0; i < coords.length; i += step) {
    // Convert to LatLng if needed
    const currCoord = coords[i]
    const prevCoord = i > 0 ? coords[i - 1] : currCoord

    if (!currCoord || !prevCoord) continue

    let curr: { lat: number; lng: number }
    let prev: { lat: number; lng: number }

    // Handle different coordinate formats
    if (Array.isArray(currCoord)) {
      curr = { lat: currCoord[0], lng: currCoord[1] }
    } else if (currCoord && 'lat' in currCoord && 'lng' in currCoord) {
      curr = currCoord as { lat: number; lng: number }
    } else {
      continue // Skip if coordinate is invalid
    }

    if (Array.isArray(prevCoord)) {
      prev = { lat: prevCoord[0], lng: prevCoord[1] }
    } else if (prevCoord && 'lat' in prevCoord && 'lng' in prevCoord) {
      prev = prevCoord as { lat: number; lng: number }
    } else {
      prev = curr
    }

    // Validate coordinates
    if (isNaN(curr.lat) || isNaN(curr.lng) || isNaN(prev.lat) || isNaN(prev.lng)) {
      continue // Skip invalid coordinates
    }

    // Calculate direction vector and angle
    const dlat = curr.lat - prev.lat
    const dlng = curr.lng - prev.lng
    const angle = Math.atan2(dlng, dlat) * (180 / Math.PI)

    // Create arrow icon using Tabler SVG
    const arrowIcon = L.divIcon({
      html: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon icon-tabler icons-tabler-outline icon-tabler-arrow-narrow-up"><path stroke="none" d="M0 0h24v24H0z" fill="none"/><path d="M12 5l0 14" /><path d="M16 9l-4 -4" /><path d="M8 9l4 -4" /></svg>`,
      className: 'arrow-icon',
      iconSize: [16, 16],
      iconAnchor: [12, 12],
    })

    // Place arrow marker at current position with rotation
    const arrow = L.marker([curr.lat, curr.lng], {
      icon: arrowIcon,
      rotationAngle: angle,
      rotationOrigin: 'center',
    } as unknown as L.MarkerOptions).addTo(map) as L.Marker

    arrows.push(arrow as unknown as L.Marker)
  }

  // Track arrows if itemId provided
  if (itemId) {
    arrowMarkers.value.set(itemId, arrows)
  }
}

function renderItem(item: PlanItem) {
  if (item.geometry.type === 'point') {
    addMarker(item)
  } else if (item.geometry.type === 'polyline') {
    // Render polyline for barricades and flows
    const coords = (item.geometry.coordinates as [number, number][]).map(
      ([lng, lat]) => [lat, lng] as L.LatLngExpression,
    )

    if ((item.type as unknown) === 'flow') {
      // Render flow with directional arrows
      const polyline = L.polyline(coords, {
        color: '#FFA500',
        weight: 12,
        opacity: 0.9,
      })
        .bindPopup(`<div style="font-size: 24px; text-align: center">➡️</div>`)
        .on('click', () => selectItem(item))
        .addTo(map)

      // Add arrow markers along the line
      addArrowsToPolyline(coords, item.id)
      markers.set(item.id, polyline as unknown as L.Marker)
    } else {
      // Regular barricade line
      const polyline = L.polyline(coords, {
        color: '#ef4444',
        weight: 3,
        opacity: 0.7,
      })
        .bindPopup(`<div style="font-size: 24px; text-align: center">🛑</div>`)
        .on('click', () => selectItem(item))
        .addTo(map)
      markers.set(item.id, polyline as unknown as L.Marker)
    }
  } else if (item.geometry.type === 'polygon') {
    // Render polygon for zones
    const coords = (item.geometry.coordinates as [number, number][]).map(
      ([lng, lat]) => [lat, lng] as L.LatLngExpression,
    )
    const polygon = L.polygon(coords, {
      color: '#8b5cf6',
      weight: 2,
      opacity: 0.7,
      fillOpacity: 0.2,
    })
      .bindPopup(`<div style="font-size: 24px; text-align: center">🟣</div>`)
      .on('click', () => selectItem(item))
      .addTo(map)
    markers.set(item.id, polygon as unknown as L.Marker)
    addLabelToZone(item)
  }
}

function addMarker(item: PlanItem) {
  const emoji = getEmoji(item.type)
  const coords = item.geometry.coordinates as [number, number]
  const marker = L.circleMarker([coords[1], coords[0]], {
    radius: 20,
    color: '#3b82f6',
    weight: 2,
    opacity: 1,
    fill: true,
  })
    .bindPopup(`<div style="font-size: 24px; text-align: center">${emoji}</div>`)
    .on('click', () => selectItem(item))

  // Add dragging behavior to marker
  const markerElement = marker.getElement() as HTMLElement | null
  if (markerElement) {
    markerElement.style.cursor = 'grab'
    markerElement.addEventListener('mousedown', (e) => {
      e.preventDefault()
      onMarkerMouseDown(e, marker, item.id)
    })
    markerElement.addEventListener('mouseover', () => {
      markerElement.style.cursor = 'grabbing'
    })
    markerElement.addEventListener('mouseout', () => {
      markerElement.style.cursor = 'grab'
    })
  }

  marker.addTo(map)
  markers.set(item.id, marker as unknown as L.Marker)
}

function onMarkerMouseDown(e: MouseEvent, marker: L.CircleMarker, itemId: string) {
  // Don't drag if we're in placement mode - let the map click handler take over
  if (placingType.value) {
    return
  }

  e.stopPropagation()
  let isDragging = false
  const startPos = { x: e.clientX, y: e.clientY }

  function onMouseMove(moveEvent: MouseEvent) {
    // Only start dragging if mouse moved more than 5px
    const dx = moveEvent.clientX - startPos.x
    const dy = moveEvent.clientY - startPos.y
    if (Math.sqrt(dx * dx + dy * dy) > 5) {
      isDragging = true
      const point = map.mouseEventToLatLng(moveEvent as unknown as MouseEvent)
      marker.setLatLng(point)
    }
  }

  function onMouseUp() {
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)

    if (isDragging) {
      const latlng = marker.getLatLng()
      const itemIdx = planItems.value.findIndex((i) => i.id === itemId)
      const item = itemIdx >= 0 ? planItems.value[itemIdx] : null
      if (item && item.geometry.type === 'point') {
        item.geometry.coordinates = [latlng.lng, latlng.lat]
      }
      saveHistory()
      showToast('✓ Asset moved', 'info')
    }
  }

  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
}

function getEmoji(type: string) {
  const emojiMap: Record<string, string> = {
    traffic_crew: '🚦',
    supervisor: '👔',
    barricade: '🛑',
    zone: '🟣',
    sign: '🪧',
    entrance: '➡️',
    parking: '🅿️',
  }
  return emojiMap[type] || '📍'
}

function getUniqueLabel(baseName: string): string {
  // Check if label already exists
  const exists = planItems.value.some((item) => item.label === baseName)
  if (!exists) {
    return baseName
  }

  // Find the highest number suffix
  let counter = 2
  let newLabel = `${baseName} (${counter})`
  while (planItems.value.some((item) => item.label === newLabel)) {
    counter++
    newLabel = `${baseName} (${counter})`
  }

  return newLabel
}

function saveHistory() {
  // Remove any future history if we've undone steps
  history.value = history.value.slice(0, historyIndex.value + 1)
  // Add current state to history
  history.value.push(JSON.parse(JSON.stringify(planItems.value)))
  historyIndex.value++
}

function undo() {
  if (historyIndex.value > 0) {
    historyIndex.value--
    planItems.value = JSON.parse(JSON.stringify(history.value[historyIndex.value]))
    // Redraw markers
    markers.forEach((marker) => map.removeLayer(marker))
    markers.clear()
    // Clean up arrows and labels too
    arrowMarkers.value.forEach((arrows) =>
      arrows.forEach((arrow) => map.removeLayer(arrow as unknown as L.Layer)),
    )
    arrowMarkers.value.clear()
    labelMarkers.value.forEach((label) => map.removeLayer(label as unknown as L.Layer))
    labelMarkers.value.clear()
    planItems.value.forEach((item) => renderItem(item))
    showToast('↶ Undone', 'info')
  }
}

function redo() {
  if (historyIndex.value < history.value.length - 1) {
    historyIndex.value++
    planItems.value = JSON.parse(JSON.stringify(history.value[historyIndex.value]))
    // Redraw markers
    markers.forEach((marker) => map.removeLayer(marker))
    markers.clear()
    // Clean up arrows and labels too
    arrowMarkers.value.forEach((arrows) =>
      arrows.forEach((arrow) => map.removeLayer(arrow as unknown as L.Layer)),
    )
    arrowMarkers.value.clear()
    labelMarkers.value.forEach((label) => map.removeLayer(label as unknown as L.Layer))
    labelMarkers.value.clear()
    planItems.value.forEach((item) => renderItem(item))
    showToast('↷ Redone', 'info')
  }
}

function startPlacing(type: string) {
  placingType.value = placingType.value === type ? null : type
  drawingMode.value = null
  if (placingType.value) {
    selectedItem.value = null
    showToast(`Ready to place ${type}`, 'info')
  }
}

function startDrawing(mode: 'barricade_line' | 'zone' | 'flow') {
  drawingMode.value = drawingMode.value === mode ? null : mode
  placingType.value = null
  drawingPoints.value = []

  // Clear any existing point markers
  drawingPointMarkers.value.forEach((marker) => map.removeLayer(marker as unknown as L.Layer))
  drawingPointMarkers.value = []

  if (drawingMode.value) {
    const modeLabel =
      mode === 'barricade_line' ? 'barricade line' : mode === 'zone' ? 'zone' : 'traffic flow'
    showToast(`Drawing ${modeLabel}...`, 'info')
  }
}

function finishDrawing() {
  if (drawingPoints.value.length < 2) {
    showToast('Need at least 2 points', 'error')
    return
  }

  const mode = drawingMode.value
  drawingMode.value = null

  // Remove the preview and point markers
  if (drawnItems.value) {
    map.removeLayer(drawnItems.value as unknown as L.Layer)
    drawnItems.value = null
  }
  drawingPointMarkers.value.forEach((marker) => map.removeLayer(marker as unknown as L.Layer))
  drawingPointMarkers.value = []

  // Save as a new item (line, zone, or flow)
  let baseLabel = '🛑 Barricade Line'
  let itemType = 'barricade'
  let itemCategory = 'routes'
  let geometryType = 'polyline'

  if (mode === 'zone') {
    baseLabel = '🟣 Zone'
    itemType = 'zone'
    itemCategory = 'zones'
    geometryType = 'polygon'
  } else if (mode === 'flow') {
    baseLabel = '➡️ Traffic Flow'
    itemType = 'flow'
    itemCategory = 'routes'
    geometryType = 'polyline'
  }

  const newItem: PlanItem = {
    id: Math.random().toString(36).substr(2, 9),
    type: itemType as PlanItem['type'],
    label: getUniqueLabel(baseLabel),
    category: itemCategory as PlanItem['category'],
    geometry: {
      type: geometryType as PlanItem['geometry']['type'],
      coordinates: drawingPoints.value,
    },
  }

  planItems.value.push(newItem)
  renderItem(newItem)
  saveHistory()
  showToast(`✓ ${newItem.label} created`, 'success')

  drawingPoints.value = []
}

function savePlan() {
  saveHistory()
  const serialized = {
    items: planItems.value,
    mapCenter: [map.getCenter().lat, map.getCenter().lng] as [number, number],
    mapZoom: map.getZoom(),
  }
  emit('update-plan', serialized)
  showToast('💾 Plan saved', 'success')
}

function zoomIn() {
  map.zoomIn()
}

function zoomOut() {
  map.zoomOut()
}

function togglePanel() {
  isPanelOpen.value = !isPanelOpen.value
  // Reload map size after panel animation completes
  setTimeout(() => {
    map.invalidateSize()
  }, 300)
}

function selectItem(item: PlanItem) {
  selectedItem.value = JSON.parse(JSON.stringify(item))
  placingType.value = null

  // If it's a polyline or polygon, show vertices
  if (
    (item.geometry.type === 'polyline' || item.geometry.type === 'polygon') &&
    Array.isArray(item.geometry.coordinates)
  ) {
    showVertices(item.geometry.coordinates as [number, number][], item.id)
  }
}

function showVertices(coords: [number, number][], itemId: string) {
  // Clear existing vertex markers
  drawingPointMarkers.value.forEach((marker) => map.removeLayer(marker as unknown as L.Layer))
  drawingPointMarkers.value = []

  // Add draggable vertex markers
  coords.forEach((coord, idx) => {
    const vertexMarker = L.circleMarker([coord[1], coord[0]], {
      radius: 8,
      color: '#0ea5e9',
      weight: 2,
      opacity: 1,
      fill: true,
      fillColor: '#0ea5e9',
      fillOpacity: 0.9,
    })
      .bindPopup(`Vertex ${idx + 1}`)
      .addTo(map)

    // Make vertex draggable
    const markerElement = vertexMarker.getElement() as HTMLElement | null
    if (markerElement) {
      markerElement.style.cursor = 'move'
      markerElement.addEventListener('mousedown', (e) => {
        e.preventDefault()
        onVertexMouseDown(e, vertexMarker, itemId, idx)
      })
    }

    drawingPointMarkers.value.push(vertexMarker)
  })

  showToast(`${coords.length} vertices. Drag to edit. Click Save when done.`, 'info')
}

function onVertexMouseDown(
  e: MouseEvent,
  marker: L.CircleMarker,
  itemId: string,
  vertexIdx: number,
) {
  e.stopPropagation()
  let isDragging = false
  const startPos = { x: e.clientX, y: e.clientY }

  function onMouseMove(moveEvent: MouseEvent) {
    const dx = moveEvent.clientX - startPos.x
    const dy = moveEvent.clientY - startPos.y
    if (Math.sqrt(dx * dx + dy * dy) > 5) {
      isDragging = true
      const point = map.mouseEventToLatLng(moveEvent as unknown as MouseEvent)
      marker.setLatLng(point)

      // Update the coordinate in selectedItem AND in planItems
      if (
        selectedItem.value &&
        (selectedItem.value.geometry.type === 'polyline' ||
          selectedItem.value.geometry.type === 'polygon')
      ) {
        const coords = selectedItem.value.geometry.coordinates as [number, number][]
        coords[vertexIdx] = [point.lng, point.lat]

        // Also update in planItems immediately
        const itemIdx = planItems.value.findIndex((i) => i.id === itemId)
        if (itemIdx >= 0) {
          const planItem = planItems.value[itemIdx]
          if (
            planItem &&
            (planItem.geometry.type === 'polyline' || planItem.geometry.type === 'polygon')
          ) {
            const itemCoords = planItem.geometry.coordinates as [number, number][]
            itemCoords[vertexIdx] = [point.lng, point.lat]
          }
        }

        // Redraw the line/polygon preview
        const polyCoords = coords.map(([lng, lat]) => [lat, lng] as L.LatLngExpression)

        // Remove the PREVIOUS editing polyline/polygon
        if (editingPolyline && map.hasLayer(editingPolyline)) {
          try {
            map.removeLayer(editingPolyline)
          } catch {
            // Ignore errors
          }
        }

        if (selectedItem.value.geometry.type === 'polyline') {
          const isFlow = (selectedItem.value.type as unknown) === 'flow'
          const newPolyline = L.polyline(polyCoords, {
            color: isFlow ? '#FFA500' : '#ef4444',
            weight: isFlow ? 12 : 3,
            opacity: isFlow ? 0.9 : 0.7,
          })
            .on('click', () => selectItem(selectedItem.value!))
            .addTo(map)

          editingPolyline = newPolyline
        } else {
          const newPolygon = L.polygon(polyCoords, {
            color: '#8b5cf6',
            weight: 2,
            opacity: 0.7,
            fillOpacity: 0.2,
          })
            .on('click', () => selectItem(selectedItem.value!))
            .addTo(map)

          addLabelToZone(selectedItem.value)
          editingPolyline = newPolygon
        }
      }
    }
  }

  function onMouseUp() {
    document.removeEventListener('mousemove', onMouseMove)
    document.removeEventListener('mouseup', onMouseUp)

    if (isDragging) {
      // Remove the temporary editing polyline
      if (editingPolyline && map.hasLayer(editingPolyline)) {
        try {
          map.removeLayer(editingPolyline)
        } catch {
          // Ignore errors
        }
      }

      // Now render the final item properly (which stores it in markers map)
      renderItem(selectedItem.value!)

      // Add arrows only once after drag is complete (for flow items)
      if (selectedItem.value && (selectedItem.value.type as unknown) === 'flow') {
        const coords = selectedItem.value.geometry.coordinates as [number, number][]
        const polyCoords = coords.map(([lng, lat]) => [lat, lng] as L.LatLngExpression)
        addArrowsToPolyline(polyCoords, itemId)
      }

      // Save the change to history for undo/redo
      saveHistory()
      emitPlanUpdate()
      showToast('✓ Vertex updated', 'info')
    }

    editingPolyline = null
  }

  document.addEventListener('mousemove', onMouseMove)
  document.addEventListener('mouseup', onMouseUp)
}

function saveItem() {
  if (!selectedItem.value) return

  const idx = planItems.value.findIndex((i) => i.id === selectedItem.value!.id)
  if (idx >= 0) {
    // Just update the existing item - don't auto-increment label when editing
    planItems.value[idx] = JSON.parse(JSON.stringify(selectedItem.value))

    // Update label on map if it's a zone
    if (selectedItem.value.geometry.type === 'polygon') {
      const polygon = markers.get(selectedItem.value.id)
      if (polygon) {
        addLabelToZone(selectedItem.value)
      }
    }
  }
  showToast('✓ Saved', 'success')
  emitPlanUpdate()
}

function emitPlanUpdate() {
  emit('update-plan', serializePlan())
}

function deleteItem() {
  if (!selectedItem.value) return
  if (!confirm(`Delete ${selectedItem.value.label}?`)) return

  const itemId = selectedItem.value.id

  // Remove from data FIRST
  const idx = planItems.value.findIndex((i) => i.id === itemId)
  if (idx >= 0) {
    planItems.value.splice(idx, 1)
  }

  // Clear any vertex markers that might be showing
  drawingPointMarkers.value.forEach((marker) => map.removeLayer(marker as unknown as L.Layer))
  drawingPointMarkers.value = []

  // Remove marker/polyline/polygon from map
  const marker = markers.get(itemId)
  if (marker) {
    try {
      // Force remove from map - try multiple ways to ensure removal
      if (map.hasLayer(marker)) {
        map.removeLayer(marker)
      } else {
        // Try direct removal anyway
        map.removeLayer(marker)
      }
    } catch {
      console.warn('Could not remove layer')
      // Try iterating through layers manually as fallback
      map.eachLayer((layer: L.Layer) => {
        const layerData = layer as unknown as { _leaflet_id?: number }
        const markerData = marker as unknown as { _leaflet_id?: number }
        const layerIdMatch = layerData._leaflet_id === markerData._leaflet_id
        if (layerIdMatch) {
          try {
            map.removeLayer(layer)
          } catch {
            // Ignore
          }
        }
      })
    }
    markers.delete(itemId)
  }

  // Remove label from map
  const label = labelMarkers.value.get(itemId)
  if (label) {
    try {
      map.removeLayer(label as unknown as L.Layer)
    } catch {
      // Ignore
    }
    labelMarkers.value.delete(itemId)
  }

  // Remove arrows from map
  const arrows = arrowMarkers.value.get(itemId)
  if (arrows) {
    arrows.forEach((arrow) => {
      try {
        map.removeLayer(arrow as unknown as L.Layer)
      } catch {
        // Ignore
      }
    })
    arrowMarkers.value.delete(itemId)
  }

  // Clear the editing polyline if it was being edited
  if (editingPolyline) {
    try {
      map.removeLayer(editingPolyline)
    } catch {
      // Ignore
    }
  }
  editingPolyline = null

  selectedItem.value = null
  showToast('✓ Deleted', 'success')
  saveHistory()
  emitPlanUpdate()
}

function serializePlan() {
  const currentCenter = map.getCenter()
  return {
    items: planItems.value,
    mapCenter: [currentCenter.lat, currentCenter.lng],
    mapZoom: map.getZoom(),
  }
}

defineExpose({ serializePlan })
</script>

<style scoped>
:deep(.leaflet-container) {
  font-family: inherit;
}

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
