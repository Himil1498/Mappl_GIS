# Mapple Maps Migration Guide

## Overview
This document tracks the migration from Google Maps to Mapple Maps API across all GIS tools.

## Status Summary

### ✅ Completed
1. **mapVisualization.ts** - All visualization cases updated to use Leaflet/Mapple
   - Infrastructure visualization
   - Circle visualization
   - Distance measurement visualization
   - Polygon visualization
   - Bookmark visualization
   - Elevation profile visualization

2. **CircleDrawingTool.tsx** - Already using MapProvider abstraction

### 🚧 In Progress
3. **DistanceMeasurementTool.tsx** - Needs migration from google.maps to MapProvider
4. **PolygonDrawingTool.tsx** - Needs migration
5. **ElevationProfileTool.tsx** - Needs migration
6. **SectorRFTool.tsx** - Needs migration
7. **DataHub.tsx** - Needs migration

## Migration Checklist for Each Tool

### For Each Tool Component:
- [ ] Replace `google.maps.Map` type with `any` (Mapple map)
- [ ] Replace `google.maps.Marker` with MapProvider.createMarker()
- [ ] Replace `google.maps.Polyline` with MapProvider.createPolyline()
- [ ] Replace `google.maps.Polygon` with MapProvider.createPolygon()
- [ ] Replace `google.maps.Circle` with MapProvider.createCircle()
- [ ] Replace `google.maps.InfoWindow` with MapProvider.createInfoWindow()
- [ ] Replace event listeners (`addListener`) with MapProvider equivalents
- [ ] Update click handlers to use MapProvider.getLatLngFromEvent()
- [ ] Remove Google-specific features (e.g., StreetView)

## API Mapping Reference

### Google Maps → Mapple/Leaflet

```typescript
// Map Type
google.maps.Map → any (Mappls map instance)

// Markers
new google.maps.Marker({...}) → MapProvider.createMarker({...})
marker.setMap(null) → marker.remove()

// Polyline
new google.maps.Polyline({...}) → MapProvider.createPolyline({...})

// Polygon
new google.maps.Polygon({...}) → MapProvider.createPolygon({...})

// Circle
new google.maps.Circle({...}) → MapProvider.createCircle({...})

// Info Window/Popup
new google.maps.InfoWindow({...}) → MapProvider.createInfoWindow({...})

// Events
map.addListener('click', fn) → MapProvider.addClickListener(map, fn)
marker.addListener('click', fn) → marker.on('click', fn)

// Coordinates
{lat: number, lng: number} → Same format (compatible)

// Remove from map
overlay.setMap(null) → overlay.remove()
```

## Known Issues & Limitations

1. **StreetView** - Not available in Mapple Maps
   - Solution: Remove StreetView functionality or disable it

2. **Elevation Service** - Google Maps specific
   - Solution: Use Mapple Elevation API or alternative

3. **Coverage Layer** - Google Maps specific
   - Solution: Remove or find Mapple equivalent

## Testing Checklist

After migration, test each tool for:
- [ ] Drawing functionality works
- [ ] Markers appear correctly
- [ ] Overlays (polylines, polygons, circles) render
- [ ] Info windows/popups display
- [ ] Event handlers (click, drag) work
- [ ] Save/load functionality intact
- [ ] No console errors related to google.maps

## Next Steps

1. Migrate DistanceMeasurementTool
2. Migrate PolygonDrawingTool
3. Migrate ElevationProfileTool
4. Migrate SectorRFTool
5. Migrate DataHub
6. Full integration testing
7. Remove all google.maps dependencies from package.json
