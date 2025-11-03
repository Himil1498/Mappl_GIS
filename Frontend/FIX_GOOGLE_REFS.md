# Fixing Google Maps References

## Critical Errors to Fix

1. **DistanceMeasurementTool.tsx:150** - `new google.maps.ElevationService()`
2. **PolygonDrawingTool.tsx:72** - `google.maps.event.removeListener`
3. **ElevationProfileTool.tsx:121** - `new google.maps.ElevationService()`
4. **SectorRFTool.tsx:107** - `google.maps.event.removeListener`

## Strategy

### For Elevation Service (Not available in Mapple)
- Comment out elevation service initialization
- Add a TODO comment to implement Mapple Elevation API
- Disable elevation features temporarily

### For Event Listeners
- Replace `google.maps.event.addListener` with Leaflet event API
- Replace `google.maps.event.removeListener` with Leaflet equivalents

### For Markers/Polylines/Polygons
- Use MapProvider methods instead of `new google.maps.*`

### For Geometry Calculations
- Use custom distance calculation functions instead of `google.maps.geometry.spherical`
- Haversine formula is already available in `elevationUtils.ts`

Let me fix these files now.
