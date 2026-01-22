import type { PlanItem, PlanJson, AssetType, ZoneType, RouteType } from './types'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any

// Convert Leaflet feature to PlanItem
export function featureToPlanItem(feature: Record<string, unknown>): PlanItem {
  const id = (feature as Any)._leaflet_id?.toString() || `item-${Date.now()}-${Math.random()}`

  let type: AssetType | ZoneType | RouteType = 'post'
  let category: 'people' | 'zones' | 'routes' = 'people'

  // Determine type from feature
  if ((feature as Any).properties?.type) {
    type = (feature as Any).properties.type
    const people: AssetType[] = [
      'supervisor',
      'post',
      'gate',
      'cone',
      'barricade',
      'entrance',
      'exit',
      'parking',
    ]
    const zones: ZoneType[] = ['restricted', 'staff_only', 'parking_zone', 'staging']
    const routes: RouteType[] = ['evacuation', 'emergency_access', 'shuttle', 'pedestrian_flow']

    if (people.includes(type as AssetType)) category = 'people'
    else if (zones.includes(type as ZoneType)) category = 'zones'
    else if (routes.includes(type as RouteType)) category = 'routes'
  }

  // Extract geometry based on layer type
  let geometry: PlanItem['geometry']

  if ((feature as Any).getLatLng) {
    // Marker
    const latlng = (feature as Any).getLatLng()
    geometry = {
      type: 'point',
      coordinates: [latlng.lat, latlng.lng],
    }
  } else if ((feature as Any).getLatLngs) {
    const latlngs = (feature as Any).getLatLngs()
    if (Array.isArray(latlngs[0]) && Array.isArray(latlngs[0][0])) {
      // Polygon
      geometry = {
        type: 'polygon',
        coordinates: latlngs.map((ring: unknown) =>
          (ring as Array<{ lat: number; lng: number }>).map((latlng) => [latlng.lat, latlng.lng]),
        ),
      }
    } else {
      // Polyline
      geometry = {
        type: 'polyline',
        coordinates: (latlngs as Array<{ lat: number; lng: number }>).map((latlng) => [
          latlng.lat,
          latlng.lng,
        ]),
      }
    }
  } else {
    throw new Error('Unknown feature geometry')
  }

  return {
    id,
    type: type as AssetType | ZoneType | RouteType,
    label: (feature as Any).properties?.label || type,
    notes: (feature as Any).properties?.notes,
    category,
    geometry,
  }
}

// Convert PlanItem back to Leaflet format (GeoJSON-like)
export function planItemToFeature(item: PlanItem): Record<string, unknown> {
  return {
    type: 'Feature',
    properties: {
      type: item.type,
      label: item.label,
      notes: item.notes,
    },
    geometry: {
      type:
        item.geometry.type === 'point'
          ? 'Point'
          : item.geometry.type === 'polygon'
            ? 'Polygon'
            : 'LineString',
      coordinates: item.geometry.coordinates,
    },
  }
}

// Serialize plan to JSON (for DB storage)
export function serializePlan(
  map: { eachLayer: (callback: (layer: unknown) => void) => void },
  mapCenter?: [number, number],
  mapZoom?: number,
): PlanJson {
  const items: PlanItem[] = []

  // Collect all feature layers
  map.eachLayer((layer: unknown) => {
    if ((layer as Any).toGeoJSON && (layer as Any).feature) {
      try {
        const item = featureToPlanItem(layer as Record<string, unknown>)
        items.push(item)
      } catch (e) {
        console.warn('Could not serialize layer:', e)
      }
    }
  })

  return {
    items,
    mapCenter,
    mapZoom,
  }
}

// Deserialize plan from JSON and render on map
export function deserializePlan(
  map: { setView?: (center: unknown[], zoom: number) => void },
  planJson: PlanJson,
  L: {
    marker: (coords: unknown[], options: unknown) => unknown
    polygon: (coords: unknown[], options: unknown) => unknown
    polyline: (coords: unknown[], options: unknown) => unknown
  },
  markersLayer: { addLayer: (layer: unknown) => void } | null,
  zonesLayer: { addLayer: (layer: unknown) => void } | null,
  routesLayer: { addLayer: (layer: unknown) => void } | null,
): void {
  if (!planJson?.items) return

  planJson.items.forEach((item) => {
    if (item.geometry.type === 'point' && Array.isArray(item.geometry.coordinates)) {
      const coords = item.geometry.coordinates as [number, number]
      const [lat, lng] = coords
      if (typeof lat === 'number' && typeof lng === 'number') {
        const marker = (L as Any).marker([lat, lng], {
          properties: {
            type: item.type,
            label: item.label,
            notes: item.notes,
          },
        })

        const targetLayer =
          item.category === 'people'
            ? markersLayer
            : item.category === 'zones'
              ? zonesLayer
              : routesLayer
        targetLayer?.addLayer(marker)
      }
    } else if (item.geometry.type === 'polygon' && Array.isArray(item.geometry.coordinates)) {
      if (Array.isArray(item.geometry.coordinates[0])) {
        const latlngs = (item.geometry.coordinates[0] as number[][]).map((c) => [c[0], c[1]])
        const polygon = (L as Any).polygon(latlngs, {
          properties: {
            type: item.type,
            label: item.label,
            notes: item.notes,
          },
        })

        const targetLayer = item.category === 'zones' ? zonesLayer : routesLayer
        targetLayer?.addLayer(polygon)
      }
    } else if (item.geometry.type === 'polyline' && Array.isArray(item.geometry.coordinates)) {
      const latlngs = (item.geometry.coordinates as number[][]).map((c) => [c[0], c[1]])
      const polyline = (L as Any).polyline(latlngs, {
        properties: {
          type: item.type,
          label: item.label,
          notes: item.notes,
        },
      })

      const targetLayer = item.category === 'routes' ? routesLayer : markersLayer
      targetLayer?.addLayer(polyline)
    }
  })
}
