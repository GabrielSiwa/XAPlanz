import type { Ref } from 'vue'
import L from 'leaflet'
import type { PlanItem } from '@/lib/types'

export interface DrawingState {
  drawingMode: Ref<'barricade_line' | 'zone' | 'flow' | null>
  drawingPoints: Ref<[number, number][]>
  drawingPointMarkers: Ref<L.CircleMarker[]>
  drawnItems: Ref<L.Polyline | L.Polygon | null>
  placingType: Ref<string | null>
}

export function useDrawingMode(map: L.Map, state: DrawingState) {
  const { drawingMode, drawingPoints, drawingPointMarkers, drawnItems, placingType } = state

  function startDrawing(mode: 'barricade_line' | 'zone' | 'flow') {
    drawingMode.value = drawingMode.value === mode ? null : mode
    placingType.value = null
    drawingPoints.value = []

    // Clear any existing point markers
    drawingPointMarkers.value.forEach((marker) => {
      try {
        map.removeLayer(marker as unknown as L.Layer)
      } catch {
        // Ignore
      }
    })
    drawingPointMarkers.value = []
  }

  function startPlacing(type: string) {
    placingType.value = placingType.value === type ? null : type
    drawingMode.value = null
  }

  function onMapClick(latlng: L.LatLng) {
    if (drawingMode.value && drawingMode.value !== 'zone') {
      // Add point to drawing
      drawingPoints.value.push([latlng.lng, latlng.lat])

      // Add visual marker
      const pointMarker = L.circleMarker(latlng, {
        radius: 6,
        color: '#3b82f6',
        weight: 2,
        opacity: 1,
        fill: true,
        fillColor: '#3b82f6',
        fillOpacity: 0.8,
      }).addTo(map)

      drawingPointMarkers.value.push(pointMarker)

      // Update preview
      if (drawingPoints.value.length > 1) {
        const polyCoords = drawingPoints.value.map(([lng, lat]) => [lat, lng] as L.LatLngExpression)

        // Remove old preview
        if (drawnItems.value) {
          try {
            map.removeLayer(drawnItems.value as unknown as L.Layer)
          } catch {
            // Ignore
          }
        }

        // Create new preview
        if (drawingMode.value === 'barricade_line') {
          drawnItems.value = L.polyline(polyCoords, {
            color: '#ef4444',
            weight: 3,
            opacity: 0.7,
          }).addTo(map)
        } else if (drawingMode.value === 'flow') {
          drawnItems.value = L.polyline(polyCoords, {
            color: '#FFA500',
            weight: 12,
            opacity: 0.9,
          }).addTo(map)
        }
      }
    } else if (drawingMode.value === 'zone') {
      // For zones, double-click to finish or add points
      drawingPoints.value.push([latlng.lng, latlng.lat])

      const pointMarker = L.circleMarker(latlng, {
        radius: 6,
        color: '#8b5cf6',
        weight: 2,
        opacity: 1,
        fill: true,
        fillColor: '#8b5cf6',
        fillOpacity: 0.8,
      }).addTo(map)

      drawingPointMarkers.value.push(pointMarker)

      // Update preview
      if (drawingPoints.value.length > 2) {
        const polyCoords = drawingPoints.value.map(([lng, lat]) => [lat, lng] as L.LatLngExpression)

        if (drawnItems.value) {
          try {
            map.removeLayer(drawnItems.value as unknown as L.Layer)
          } catch {
            // Ignore
          }
        }

        drawnItems.value = L.polygon(polyCoords, {
          color: '#8b5cf6',
          weight: 2,
          opacity: 0.7,
          fillOpacity: 0.2,
        }).addTo(map)
      }
    }
  }

  function finishDrawing(
    getUniqueLabel: (baseName: string) => string,
    onItemCreated: (item: PlanItem) => void,
  ) {
    if (drawingPoints.value.length < 2) {
      return false // Not enough points
    }

    const mode = drawingMode.value
    drawingMode.value = null

    // Remove the preview and point markers
    if (drawnItems.value) {
      try {
        map.removeLayer(drawnItems.value as unknown as L.Layer)
      } catch {
        // Ignore
      }
      drawnItems.value = null
    }
    drawingPointMarkers.value.forEach((marker) => {
      try {
        map.removeLayer(marker as unknown as L.Layer)
      } catch {
        // Ignore
      }
    })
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

    onItemCreated(newItem)
    drawingPoints.value = []

    return true
  }

  return {
    startDrawing,
    startPlacing,
    onMapClick,
    finishDrawing,
  }
}
