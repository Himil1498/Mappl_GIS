# Mappls (MapMyIndia) Migration Guide

## 🎯 Current Status: Foundation Complete (40%)

---

## ✅ What Has Been Completed

### 1. Configuration & Environment Setup

**Backend (`Backend/.env`)**
```bash
DB_USER=root
DB_PASSWORD=H!m!l@1498@!!
DB_NAME=opticonnect_gis
PORT=5000
FRONTEND_URL=http://localhost:3000
APP_URL=http://localhost:3000
```

**Frontend (`Frontend/.env`)**
```bash
PORT=3000
REACT_APP_MAPPLS_SDK_KEY=8956e55f92f8b202fcc5a9137b658db7
REACT_APP_MAPPLS_CLIENT_ID=96dHZVzsAu...
REACT_APP_MAPPLS_CLIENT_SECRET=lrFxI-iSEg...
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_API_BASE_URL=http://localhost:5000/api
```

### 2. Dependencies Cleaned Up

**Removed from `package.json`:**
- `@googlemaps/js-api-loader`
- `@googlemaps/react-wrapper`
- `@types/google.maps`

**Added:** Mappls SDK loads via CDN (no npm package needed)

### 3. Core Infrastructure Created

**New Files:**
1. **`src/contexts/MapplsContext.tsx`** - Replaces GoogleMapsContext
   - Loads Mappls SDK dynamically
   - Backward-compatible `useGoogleMaps` hook
   - Integrated with Redux

2. **`src/utils/mapProvider.ts`** - Abstraction layer
   - Unified interface for map operations
   - Helper functions for calculations
   - Easy-to-use API for all tools

**Updated Files:**
1. **`src/App.tsx`** - Uses MapplsProvider
2. **`src/config/mapConfig.ts`** - Mappls-compatible
3. **`src/pages/MapPage.tsx`** - Core initialization updated

---

## 🔄 Migration Pattern for GIS Tools

Each GIS tool needs these updates:

### Step 1: Update Type Declarations

**Before:**
```typescript
interface ToolProps {
  map: google.maps.Map | null;
}

const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
const [polyline, setPolyline] = useState<google.maps.Polyline | null>(null);
```

**After:**
```typescript
interface ToolProps {
  map: any | null; // Mappls map instance
}

const [markers, setMarkers] = useState<any[]>([]);
const [polyline, setPolyline] = useState<any | null>(null);
```

### Step 2: Import MapProvider

```typescript
import MapProvider from "../../utils/mapProvider";
```

### Step 3: Replace Google Maps API Calls

#### Creating Markers

**Before:**
```typescript
const marker = new google.maps.Marker({
  position: { lat, lng },
  map: map,
  draggable: true,
  title: "Point"
});
```

**After:**
```typescript
const marker = MapProvider.createMarker({
  position: { lat, lng },
  map: map,
  draggable: true,
  title: "Point"
});
```

#### Creating Polylines

**Before:**
```typescript
const polyline = new google.maps.Polyline({
  path: points,
  strokeColor: "#FF0000",
  strokeWeight: 2,
  map: map
});
```

**After:**
```typescript
const polyline = MapProvider.createPolyline({
  path: points,
  strokeColor: "#FF0000",
  strokeWeight: 2,
  map: map
});
```

#### Creating Polygons

**Before:**
```typescript
const polygon = new google.maps.Polygon({
  paths: points,
  strokeColor: "#FF0000",
  fillColor: "#FF0000",
  fillOpacity: 0.35,
  map: map
});
```

**After:**
```typescript
const polygon = MapProvider.createPolygon({
  paths: points,
  strokeColor: "#FF0000",
  fillColor: "#FF0000",
  fillOpacity: 0.35,
  map: map
});
```

#### Creating Circles

**Before:**
```typescript
const circle = new google.maps.Circle({
  center: { lat, lng },
  radius: 1000,
  strokeColor: "#FF0000",
  fillColor: "#FF0000",
  map: map
});
```

**After:**
```typescript
const circle = MapProvider.createCircle({
  center: { lat, lng },
  radius: 1000,
  strokeColor: "#FF0000",
  fillColor: "#FF0000",
  map: map
});
```

#### Creating Info Windows

**Before:**
```typescript
const infoWindow = new google.maps.InfoWindow({
  content: "<div>Hello</div>",
  position: { lat, lng }
});
infoWindow.open(map);
```

**After:**
```typescript
const infoWindow = MapProvider.createInfoWindow({
  content: "<div>Hello</div>",
  position: { lat, lng },
  map: map
});
```

### Step 4: Update Event Listeners

**Before:**
```typescript
map.addListener('click', (event) => {
  const lat = event.latLng.lat();
  const lng = event.latLng.lng();
  // ...
});
```

**After:**
```typescript
MapProvider.addClickListener(map, (event) => {
  const latLng = MapProvider.getLatLngFromEvent(event);
  if (latLng) {
    const { lat, lng } = latLng;
    // ...
  }
});
```

### Step 5: Use Built-in Calculations

**Distance Calculation:**
```typescript
const distance = MapProvider.calculateDistance(point1, point2);
const formattedDistance = MapProvider.formatDistance(distance);
```

**Area Calculation:**
```typescript
const area = MapProvider.calculatePolygonArea(path);
const formattedArea = MapProvider.formatArea(area);
```

**Circle Area:**
```typescript
const area = MapProvider.calculateCircleArea(radius);
```

### Step 6: Remove Overlays

**Before:**
```typescript
marker.setMap(null);
polyline.setMap(null);
```

**After:**
```typescript
MapProvider.removeOverlay(marker);
MapProvider.removeOverlay(polyline);
```

---

## 📝 Specific Tool Migration Instructions

### 1. Distance Measurement Tool
**File:** `src/components/tools/DistanceMeasurementTool.tsx`
**Lines:** 2,133
**Google Maps calls:** 21

**Key Changes:**
1. Replace all `google.maps.Marker` with `MapProvider.createMarker`
2. Replace `google.maps.Polyline` with `MapProvider.createPolyline`
3. Use `MapProvider.calculateDistance` for measurements
4. **Elevation Service**:
   - Option 1: Use Mappls Elevation API (if available)
   - Option 2: Use Open-Elevation API: `https://api.open-elevation.com/api/v1/lookup`
   - Option 3: Disable elevation feature
5. **Street View**:
   - Remove Street View features (Mappls doesn't have equivalent)
   - Or keep code but disable the feature

### 2. Polygon Drawing Tool
**File:** `src/components/tools/PolygonDrawingTool.tsx`

**Key Changes:**
1. Replace `google.maps.Polygon` with `MapProvider.createPolygon`
2. Use `MapProvider.calculatePolygonArea` and `calculatePolygonPerimeter`
3. Update vertex editing logic for Mappls

### 3. Circle Drawing Tool
**File:** `src/components/tools/CircleDrawingTool.tsx`

**Key Changes:**
1. Replace `google.maps.Circle` with `MapProvider.createCircle`
2. Use `MapProvider.calculateCircleArea` and `calculateCirclePerimeter`

### 4. Elevation Profile Tool
**File:** `src/components/tools/ElevationProfileTool.tsx`

**Key Changes:**
1. Replace Google Elevation API with alternative
2. Recommended: Open-Elevation API
   ```typescript
   const response = await fetch(
     `https://api.open-elevation.com/api/v1/lookup?locations=${lat},${lng}`
   );
   ```

### 5. Sector RF Tool
**File:** `src/components/tools/SectorRFTool.tsx`

**Key Changes:**
1. Replace marker creation
2. Draw sectors using `MapProvider.createPolygon` with calculated arc points

### 6. Infrastructure Management Tool
**File:** `src/components/tools/InfrastructureManagementTool.tsx`

**Key Changes:**
1. Replace marker creation
2. KML import: Use custom parser or library (not Google-specific)

---

## 🛠️ Quick Start Commands

### First-Time Setup

```bash
# 1. Navigate to Frontend directory
cd Frontend

# 2. Remove node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# 3. Navigate to Backend directory
cd ../Backend

# 4. Install dependencies (if needed)
npm install

# 5. Start Backend (Terminal 1)
cd Backend
npm start
# Should start on port 5000

# 6. Start Frontend (Terminal 2)
cd Frontend
npm start
# Should start on port 3000

# 7. Open browser
http://localhost:3000
```

### Verify Setup

1. **Check Browser Console**: Should see "Mappls API has been successfully loaded"
2. **Check Map Loads**: Map should display with Mappls tiles
3. **Check Backend Connection**: Login should work

---

## 🐛 Troubleshooting

### Issue: Mappls SDK Not Loading

**Solution:**
1. Check browser console for errors
2. Verify SDK key in `.env`
3. Check internet connection (SDK loads from CDN)
4. Clear browser cache

### Issue: Map Not Displaying

**Solution:**
1. Check `mapContainerRef` in MapPage.tsx
2. Verify `createMap` is being called
3. Check browser console for Mappls errors
4. Ensure container has height: `height: 100vh` or similar

### Issue: TypeScript Errors

**Solution:**
1. Change `google.maps.*` types to `any`
2. Use MapProvider types instead
3. Run `npm install` to update dependencies

### Issue: Backend Connection Failed

**Solution:**
1. Verify backend is running on port 5000
2. Check MySQL is running
3. Verify database credentials in `Backend/.env`
4. Check CORS settings allow localhost:3000

---

## 📚 Resources

### Mappls Documentation
- **Main Docs**: https://about.mappls.com/api/
- **Map SDK**: https://about.mappls.com/api/web-sdk/
- **Console**: https://apis.mappls.com/console/
- **Sample Code**: https://github.com/MapmyIndia

### Your API Keys
- **SDK Key**: `8956e55f92f8b202fcc5a9137b658db7`
- Get production keys at: https://apis.mappls.com/console/

### Alternative APIs
- **Open Elevation**: https://open-elevation.com/
- **GeoJSON Tools**: https://geojson.io/

---

## 🎯 Next Steps (In Order)

### Immediate (Day 8-9)
1. ✅ Run `npm install` in Frontend
2. ✅ Test basic map loading
3. ⏳ Migrate Distance Measurement Tool
4. ⏳ Test distance tool end-to-end

### Short Term (Day 10-12)
5. Migrate Polygon Drawing Tool
6. Migrate Circle Drawing Tool
7. Test both tools

### Medium Term (Day 13-15)
8. Research Elevation API alternative
9. Migrate Elevation Profile Tool
10. Migrate Sector RF Tool
11. Migrate Infrastructure Tool

### Final Phase (Day 16-23)
12. Update UI components
13. Implement map theming
14. Comprehensive testing
15. Update documentation

---

## 💡 Tips for Success

1. **Test Incrementally**: Test each tool after migration
2. **Use MapProvider**: Don't call Mappls API directly
3. **Keep Backend Unchanged**: All backend code works as-is
4. **Console Logging**: Add console.log to debug Mappls behavior
5. **Mappls vs Google**: Some features won't have equivalents (Street View)
6. **User Expectations**: Communicate any feature removals to users

---

## 📞 Need Help?

- **Mappls Support**: support@mappls.com
- **Documentation**: Check MAPPLS_MIGRATION_STATUS.md for progress
- **Code Examples**: See mapProvider.ts for usage patterns

---

**Last Updated**: Day 8 of Migration
**Foundation Status**: ✅ Complete
**Tools Status**: 🚧 In Progress
**Estimated Completion**: Day 23
