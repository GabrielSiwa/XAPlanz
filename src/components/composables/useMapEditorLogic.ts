import type { Ref } from 'vue'
import L from 'leaflet'
import type { PlanItem } from '@/lib/types'
import { createArrowMarkers, deleteArrows } from '../utils/arrowRenderer'

export interface MapEditorState {
  planItems: Ref<PlanItem[]>
  selectedItem: Ref<PlanItem | null>
  markers: Ref<Map<string, L.Marker>>
  polygons: Ref<Map<string, L.Polygon>>
  polylines: Ref<Map<string, L.Polyline>>
  arrowMarkers: Ref<Map<string, L.Marker[]>>
  labelMarkers: Ref<Map<string, L.Marker>>
  history: Ref<PlanItem[][]>
  historyIndex: Ref<number>
}

export function useMapEditorLogic(map: L.Map, state: MapEditorState) {
  const { planItems, selectedItem, markers, arrowMarkers, labelMarkers, history, historyIndex } =
    state
  let editingPolyline: L.Polyline | L.Polygon | null = null

  function calculatePolygonCenter(coords: L.LatLngExpression[]): L.LatLng {
    const latlngs = coords.map((coord) => {
      if (Array.isArray(coord)) {
        return L.latLng(coord[0], coord[1])
      }
      // Handle object-based coordinates
      const lat = (coord && 'lat' in coord ? coord.lat : undefined) || 0
      const lng = (coord && 'lng' in coord ? coord.lng : undefined) || 0
      return L.latLng(lat, lng)
    })
    return L.latLngBounds(latlngs).getCenter()
  }

  function addLabelToZone(item: PlanItem) {
    if (item.geometry.type !== 'polygon') return

    const coords = item.geometry.coordinates as L.LatLngExpression[]
    const center = calculatePolygonCenter(coords)
    const labelText = item.label.substring(0, 15)

    // Remove old label
    const oldLabel = labelMarkers.value.get(item.id)
    if (oldLabel) {
      map.removeLayer(oldLabel as unknown as L.Layer)
    }

    // Add new label
    const label = L.marker(center, {
      icon: L.divIcon({
        html: `<div style="color: #8b5cf6; font-weight: bold; text-shadow: 1px 1px 3px white; pointer-events: none;">${labelText}</div>`,
        className: '',
        iconSize: [100, 20],
        iconAnchor: [50, 10],
      }),
    }).addTo(map)

    labelMarkers.value.set(item.id, label)
  }

  function renderItem(item: PlanItem) {
    // Remove existing visual elements for this item
    const existing = markers.value.get(item.id)
    if (existing) {
      try {
        map.removeLayer(existing as unknown as L.Layer)
      } catch {
        // Ignore
      }
    }

    deleteArrows(map, arrowMarkers.value, item.id)

    if (item.geometry.type === 'point') {
      addMarker(item)
    } else if (item.geometry.type === 'polyline') {
      const coords = item.geometry.coordinates as [number, number][]
      const polyCoords = coords.map(([lng, lat]) => L.latLng(lat, lng))

      const isFlow = (item.type as unknown) === 'flow'
      const polyline = L.polyline(polyCoords, {
        color: isFlow ? '#FFA500' : '#ef4444',
        weight: isFlow ? 12 : 3,
        opacity: isFlow ? 0.9 : 0.7,
      })
        .on('click', () => selectItem(item))
        .addTo(map)

      markers.value.set(item.id, polyline as unknown as L.Marker)

      // Add arrows for flow
      if (isFlow) {
        const polylineCoords = coords.map(([lng, lat]) => [lat, lng] as L.LatLngExpression)
        createArrowMarkers(map, polylineCoords, arrowMarkers.value, item.id)
      }
    } else if (item.geometry.type === 'polygon') {
      const coords = item.geometry.coordinates as [number, number][]
      const polyCoords = coords.map(([lng, lat]) => L.latLng(lat, lng))

      const polygon = L.polygon(polyCoords, {
        color: '#8b5cf6',
        weight: 2,
        opacity: 0.7,
        fillOpacity: 0.2,
      })
        .on('click', () => selectItem(item))
        .addTo(map)

      markers.value.set(item.id, polygon as unknown as L.Marker)
      addLabelToZone(item)
    }
  }

  function addMarker(item: PlanItem) {
    if (item.geometry.type !== 'point') return

    const [lng, lat] = item.geometry.coordinates as [number, number]
    const emoji = getEmoji(item.category)

    const marker = L.marker([lat, lng], {
      icon: L.divIcon({
        html: `<div style="font-size: 2rem; cursor: pointer; user-select: none;">${emoji}</div>`,
        className: '',
        iconSize: [40, 40],
        iconAnchor: [20, 40],
      }),
    })
      .bindPopup(item.label)
      .on('click', () => selectItem(item))
      .addTo(map)

    markers.value.set(item.id, marker)
  }

  function getEmoji(type: string): string {
    const emojiMap: Record<string, string> = {
      assets: '🚦',
      zones: '🟣',
      routes: '➡️',
    }
    return emojiMap[type] || '📍'
  }

  function getUniqueLabel(baseName: string): string {
    let count = 1
    let label = baseName
    while (planItems.value.some((item) => item.label === label)) {
      label = `${baseName} ${count}`
      count++
    }
    return label
  }

  function saveHistory() {
    // Remove any future history if we've undone and are making new changes
    if (historyIndex.value < history.value.length - 1) {
      history.value = history.value.slice(0, historyIndex.value + 1)
    }

    history.value.push(JSON.parse(JSON.stringify(planItems.value)))
    historyIndex.value = history.value.length - 1

    // Limit history to last 50 states
    if (history.value.length > 50) {
      history.value.shift()
      historyIndex.value = Math.max(0, historyIndex.value - 1)
    }
  }

  function selectItem(item: PlanItem) {
    selectedItem.value = JSON.parse(JSON.stringify(item))

    // If it's a polyline or polygon, show vertices
    if (
      (item.geometry.type === 'polyline' || item.geometry.type === 'polygon') &&
      Array.isArray(item.geometry.coordinates)
    ) {
      showVertices(item.geometry.coordinates as [number, number][], item.id, undefined)
    }
  }

  function showVertices(
    coords: [number, number][],
    itemId: string,
    drawingPointMarkers?: Ref<L.CircleMarker[]>,
  ) {
    // If drawingPointMarkers not provided, this is in selectItem context
    // In that case, we'll create markers locally for editing
    const markers: L.CircleMarker[] = []

    // Clear existing vertex markers
    if (drawingPointMarkers) {
      drawingPointMarkers.value.forEach((marker) => {
        try {
          map.removeLayer(marker as unknown as L.Layer)
        } catch {
          // Ignore
        }
      })
      drawingPointMarkers.value = []
    }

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

      if (drawingPointMarkers) {
        drawingPointMarkers.value.push(vertexMarker)
      } else {
        markers.push(vertexMarker)
      }
    })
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
          createArrowMarkers(map, polyCoords, arrowMarkers.value, itemId)
        }

        // Save the change to history for undo/redo
        saveHistory()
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
      planItems.value[idx] = JSON.parse(JSON.stringify(selectedItem.value))

      // Update label on map if it's a zone
      if (selectedItem.value.geometry.type === 'polygon') {
        const polygon = markers.value.get(selectedItem.value.id)
        if (polygon) {
          addLabelToZone(selectedItem.value)
        }
      }
    }
  }

  function deleteItem(drawingPointMarkers: Ref<L.CircleMarker[]>) {
    if (!selectedItem.value) return
    if (!confirm(`Delete ${selectedItem.value.label}?`)) return

    const itemId = selectedItem.value.id

    // Remove from data FIRST
    const idx = planItems.value.findIndex((i) => i.id === itemId)
    if (idx >= 0) {
      planItems.value.splice(idx, 1)
    }

    // Clear any vertex markers that might be showing
    drawingPointMarkers.value.forEach((marker) => {
      try {
        map.removeLayer(marker as unknown as L.Layer)
      } catch {
        // Ignore
      }
    })
    drawingPointMarkers.value = []

    // Remove marker/polyline/polygon from map
    const marker = markers.value.get(itemId)
    if (marker) {
      try {
        if (map.hasLayer(marker)) {
          map.removeLayer(marker)
        }
      } catch {
        // Fallback: try iterating through layers manually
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
    }

    markers.value.delete(itemId)
    deleteArrows(map, arrowMarkers.value, itemId)

    const label = labelMarkers.value.get(itemId)
    if (label) {
      try {
        map.removeLayer(label as unknown as L.Layer)
      } catch {
        // Ignore
      }
      labelMarkers.value.delete(itemId)
    }

    selectedItem.value = null
    saveHistory()
  }

  return {
    calculatePolygonCenter,
    addLabelToZone,
    renderItem,
    addMarker,
    getEmoji,
    getUniqueLabel,
    saveHistory,
    selectItem,
    showVertices,
    saveItem,
    deleteItem,
  }
}
