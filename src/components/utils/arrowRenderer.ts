import L from 'leaflet'

export function createArrowMarkers(
  map: L.Map,
  coords: L.LatLngExpression[],
  arrowMarkers: Map<string, L.Marker[]>,
  itemId?: string,
) {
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
    arrowMarkers.set(itemId, arrows)
  }

  return arrows
}

export function deleteArrows(map: L.Map, arrowMarkers: Map<string, L.Marker[]>, itemId: string) {
  const arrows = arrowMarkers.get(itemId)
  if (arrows) {
    arrows.forEach((arrow) => {
      map.removeLayer(arrow)
    })
    arrowMarkers.delete(itemId)
  }
}
