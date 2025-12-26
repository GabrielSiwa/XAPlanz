<template>
  <div class="card">
    <div class="flex justify-between items-center mb-4">
      <h3 class="text-xl font-bold">Find Location on Map</h3>
      <button @click="$emit('close')" class="text-gray-500 hover:text-gray-700">✕</button>
    </div>

    <!-- Search Bar -->
    <div class="mb-4">
      <label class="block text-sm font-medium text-gray-700 mb-2">Search Location</label>
      <div class="relative" style="z-index: 50">
        <div class="flex gap-2">
          <input
            v-model="searchQuery"
            type="text"
            class="input flex-1"
            placeholder="Search for a location (e.g., Times Square, NYC)..."
            @keyup.enter="searchLocation"
            @input="onSearchInput"
          />
          <button
            @click="searchLocation"
            class="btn-primary"
            :disabled="!searchQuery || searchLoading"
          >
            {{ searchLoading ? '...' : 'Search' }}
          </button>
        </div>

        <!-- Search Results Dropdown -->
        <div
          v-if="searchResults.length > 0"
          class="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-300 rounded-lg shadow-xl z-50 max-h-64 overflow-y-auto"
        >
          <button
            v-for="(result, index) in searchResults"
            :key="index"
            @click="selectSearchResult(result)"
            class="w-full text-left px-4 py-3 hover:bg-blue-50 border-b last:border-b-0 transition block"
          >
            <p class="font-medium text-gray-900">{{ result.display_name.split(',')[0] }}</p>
            <p class="text-xs text-gray-500">
              {{ result.display_name.split(',').slice(1).join(',').trim() }}
            </p>
          </button>
        </div>
      </div>
      <p class="text-sm text-gray-500 mt-2">Start typing to search, or click on the map</p>
    </div>

    <!-- Map -->
    <div ref="mapContainer" class="h-96 rounded-lg border border-gray-300 mb-4"></div>

    <!-- Selected Location Info -->
    <div v-if="selectedLocation" class="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
      <h4 class="font-bold text-blue-900 mb-2">Selected Location</h4>
      <p class="text-sm text-blue-800">
        <strong>Latitude:</strong> {{ selectedLocation.lat.toFixed(6) }}
      </p>
      <p class="text-sm text-blue-800">
        <strong>Longitude:</strong> {{ selectedLocation.lng.toFixed(6) }}
      </p>
    </div>

    <!-- Site Name Input -->
    <div class="mb-4">
      <label class="block text-sm font-medium text-gray-700 mb-1">Site Name</label>
      <input
        v-model="siteName"
        type="text"
        class="input"
        placeholder="Enter site name..."
        required
      />
    </div>

    <!-- Create Button -->
    <button
      @click="createSite"
      class="btn-primary w-full"
      :disabled="!selectedLocation || !siteName || loading"
    >
      {{ loading ? 'Creating Site...' : 'Create Site' }}
    </button>

    <p v-if="error" class="text-red-600 text-sm mt-4">{{ error }}</p>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import L from 'leaflet'
import { useSitesStore } from '@/stores/sites'

const emit = defineEmits<{
  close: []
  created: [siteId: string]
}>()

const sitesStore = useSitesStore()

const mapContainer = ref<HTMLElement>()
let map: L.Map
let marker: L.Marker

const searchQuery = ref('')
const searchResults = ref<Array<{ lat: number; lng: number; display_name: string }>>([])
const searchLoading = ref(false)
const selectedLocation = ref<{ lat: number; lng: number } | null>(null)
const siteName = ref('')
const loading = ref(false)
const error = ref('')
let searchTimeout: ReturnType<typeof setTimeout>

onMounted(() => {
  initializeMap()
})

function initializeMap() {
  if (!mapContainer.value) return

  // Calgary coordinates: 51.0447° N, 114.0719° W
  map = L.map(mapContainer.value).setView([51.0447, -114.0719], 14)

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19,
  }).addTo(map)

  // Click to select location
  map.on('click', (e: L.LeafletMouseEvent) => {
    selectedLocation.value = { lat: e.latlng.lat, lng: e.latlng.lng }
    updateMarker()
  })
}

function updateMarker() {
  if (!selectedLocation.value) return

  if (marker) {
    marker.setLatLng([selectedLocation.value.lat, selectedLocation.value.lng])
  } else {
    marker = L.marker([selectedLocation.value.lat, selectedLocation.value.lng]).addTo(map)
  }

  map.panTo([selectedLocation.value.lat, selectedLocation.value.lng])
}

async function searchLocation() {
  if (!searchQuery.value) return

  error.value = ''
  searchLoading.value = true

  try {
    // Using OpenStreetMap Nominatim API (free, no key needed)
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery.value)}&limit=5`,
    )
    const results = await response.json()

    if (results.length === 0) {
      error.value = 'Location not found. Try a different search.'
      searchResults.value = []
      return
    }

    const result = results[0]
    selectedLocation.value = {
      lat: parseFloat(result.lat),
      lng: parseFloat(result.lon),
    }
    updateMarker()
    searchResults.value = []
  } catch (e: unknown) {
    const error_msg = e instanceof Error ? e.message : 'Unknown error'
    error.value = 'Error searching location: ' + error_msg
  } finally {
    searchLoading.value = false
  }
}

function onSearchInput() {
  // Clear previous timeout
  if (searchTimeout) clearTimeout(searchTimeout)

  // Close results if search is empty
  if (!searchQuery.value) {
    searchResults.value = []
    return
  }

  // Debounce search - wait 500ms after user stops typing
  searchTimeout = setTimeout(() => {
    performAutoSearch()
  }, 500)
}

async function performAutoSearch() {
  if (!searchQuery.value) return

  error.value = ''
  searchLoading.value = true

  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery.value)}&limit=5`,
    )
    const results = (await response.json()) as Array<{
      lat: string
      lon: string
      display_name: string
    }>
    searchResults.value = results.map((r) => ({
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lon),
      display_name: r.display_name,
    }))
  } catch (e: unknown) {
    const error_msg = e instanceof Error ? e.message : 'Unknown error'
    error.value = 'Error searching: ' + error_msg
    searchResults.value = []
  } finally {
    searchLoading.value = false
  }
}

function selectSearchResult(result: { lat: number; lng: number; display_name: string }) {
  selectedLocation.value = {
    lat: result.lat,
    lng: result.lng,
  }
  searchQuery.value = (((result.display_name as string) || '') as string).split(',')[0] || ''
  searchResults.value = []
  updateMarker()
}

async function createSite() {
  if (!selectedLocation.value || !siteName.value) {
    error.value = 'Please select a location and enter a site name'
    return
  }

  loading.value = true
  error.value = ''

  const result = await sitesStore.createSite({
    name: siteName.value,
    center_lat: selectedLocation.value.lat,
    center_lng: selectedLocation.value.lng,
    zoom: 15,
  })

  loading.value = false

  if (result) {
    emit('created', result.id)
  } else {
    error.value = sitesStore.error || 'Failed to create site'
  }
}
</script>
