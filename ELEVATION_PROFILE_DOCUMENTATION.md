# Elevation Profile Tool - Documentation

## Overview
The Elevation Profile Tool is a full-width bottom mini graph that allows users to analyze terrain elevation between two points on a map while keeping the map fully visible and interactive.

---

## 📦 Packages Used

### Core Libraries
- **React** (`react`) - UI framework
- **Chart.js** (`chart.js`) - Graph rendering engine
- **react-chartjs-2** - React wrapper for Chart.js
- **Google Maps API** - Map integration and elevation data

### Chart.js Components
```javascript
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from "chart.js";
```

### State Management
- **Redux Toolkit** (`@reduxjs/toolkit`) - User state management
- **React Hooks** - Local component state

### UI/UX
- **Tailwind CSS** - Styling
- **Toast Notifications** - User feedback

---

## 🎯 Key Features

### 1. **Three View Modes**
- **Mini Mode** (h-80 / 320px) - Default bottom bar, map stays visible
- **Max Mode** (h-90vh) - Expanded view with full statistics
- **Full Mode** - Complete fullscreen immersive experience

### 2. **Interactive Graph**
- Hover to preview location on map
- Click to pin specific elevation points
- Real-time marker synchronization
- Live preview toggle (ON/OFF)

### 3. **Elevation Analytics**
- Distance between points
- Highest elevation point
- Lowest elevation point
- Elevation gain
- Elevation loss

### 4. **Map Integration**
- Place start point (A) and end point (B)
- Draggable point editing
- Visual markers with labels
- Polyline path visualization
- High/Low point markers with bounce animation

---

## 🔄 How It Works

### **Step 1: Initialize**
```
User opens Elevation Profile Tool
↓
Google Maps Elevation Service initialized
↓
Bottom mini graph bar appears (Mini Mode)
```

### **Step 2: Place Points**
```
User clicks map → Point A placed (Green marker)
↓
User clicks map → Point B placed (Red marker)
↓
Blue polyline drawn between points
↓
Calculate distance using spherical geometry
```

### **Step 3: Fetch Elevation Data**
```
Send path request to Google Elevation API
↓
Sample 100 points along the path
↓
Process elevation results
↓
Calculate statistics (high, low, gain, loss)
```

### **Step 4: Render Graph**
```
Create Chart.js line graph
↓
Display in bottom full-width bar
↓
Enable interactive features
```

### **Step 5: User Interactions**
```
Hover graph → Yellow marker shows location on map
Click graph → Purple marker pins location
Edit mode → Drag points A & B to adjust
Save → Store profile to database
```

---

## 🎨 UI Architecture

### **Mini Mode (Default)**
```
┌────────────────────────────────────────────────────┐
│ Elevation Profile │ Stats │ [Mini/Max] [LIVE] [Full] [Clear] [Edit] [Save] [X] │
├────────────────────────────────────────────────────┤
│     📊 Interactive Graph (320px height)            │
│     ════════════════════════════════════════       │
└────────────────────────────────────────────────────┘
```

### **Max Mode (Expanded)**
```
┌────────────────────────────────────────────────────┐
│ Elevation Profile │ Controls                        │
├────────────────────────────────────────────────────┤
│ [Distance] [Highest] [Lowest] [Gain] - Stats Grid │
├────────────────────────────────────────────────────┤
│                                                     │
│        📊 Large Interactive Graph (90vh)           │
│        ════════════════════════════════            │
│                                                     │
└────────────────────────────────────────────────────┘
```

### **Full Mode (Fullscreen Modal)**
```
Full screen overlay with immersive graph view
Includes legend and detailed statistics
```

---

## 🛠️ Core Functionality

### **1. Point Placement**
```javascript
addPoint(lat, lng)
  ↓ Check if inside India boundary
  ↓ Verify user has region access
  ↓ Create marker with label (A/B)
  ↓ Add to map with animation
  ↓ Store coordinates
```

### **2. Elevation Calculation**
```javascript
fetchElevationProfile()
  ↓ Create path request with 100 samples
  ↓ Call Google Elevation API
  ↓ Process results
  ↓ Calculate distance for each point
  ↓ Find high/low points
  ↓ Calculate gain/loss
  ↓ Update graph
```

### **3. Graph Interaction**
```javascript
handleGraphHover(event, elements)
  ↓ Get data point index
  ↓ Extract lat/lng
  ↓ Create/update yellow hover marker
  ↓ Show info window with elevation
  ↓ Pan map to location
```

```javascript
handleGraphClick(event, elements)
  ↓ Get data point index
  ↓ Create purple pinned marker
  ↓ Show info window
  ↓ Keep marker until removed
```

### **4. Edit Mode**
```javascript
toggleEditMode()
  ↓ Enable marker dragging
  ↓ Listen for dragend events
  ↓ Update point coordinates
  ↓ Recalculate elevation
  ↓ Refresh graph
```

### **5. Save Profile**
```javascript
handleSave()
  ↓ Validate name input
  ↓ Create profile object
  ↓ Send to backend API
  ↓ Track analytics
  ↓ Clear all and reset
```

---

## 🎮 User Controls

| Button | Function |
|--------|----------|
| **Mini/Max** | Toggle between 320px and 90vh height |
| **LIVE** | Enable/disable hover preview |
| **Full** | Open fullscreen modal |
| **Clear** | Remove all points and reset |
| **Edit** | Enable dragging points A & B |
| **Save** | Save profile to database |
| **Close (X)** | Close the tool |

---

## 🔍 Interactive Features

### **Live Preview (LIVE Toggle)**
- **ON**: Hovering graph shows orange marker on map
- **OFF**: Hover disabled, reduces map clutter

### **Point Pinning**
- Click any point on graph
- Purple marker placed on map
- Info window shows details
- Click X button to remove pin

### **High/Low Markers**
- **Green (H)**: Highest elevation point with bounce animation
- **Blue (L)**: Lowest elevation point with bounce animation
- Click markers to see info windows

---

## 📊 Statistics Displayed

### **In Mini Mode (Inline Badges)**
- Distance (blue)
- Highest elevation (green)
- Lowest elevation (cyan)

### **In Max Mode (Grid Cards)**
- Distance
- Highest elevation
- Lowest elevation
- Elevation gain

---

## 🔐 Security & Validation

### **Boundary Check**
```javascript
isPointInsideIndia(lat, lng)
  ↓ Verify point is within India boundaries
  ↓ Show warning if outside
```

### **Region Access**
```javascript
isPointInAssignedRegion(lat, lng, user)
  ↓ Check user's assigned regions
  ↓ Validate access permissions
  ↓ Deny if unauthorized
```

---

## 💾 Data Flow

### **Save to Backend**
```javascript
elevationProfileService.create({
  profile_name: string,
  start_point: {lat, lng},
  end_point: {lat, lng},
  elevation_data: array,
  total_distance: number,
  max_elevation: number,
  min_elevation: number,
  notes: string
})
```

### **Analytics Tracking**
```javascript
trackToolUsage({
  toolName: "elevation-profile",
  userId: user?.id,
  userName: user?.name,
  duration: seconds
})
```

---

## 🎨 Styling System

### **Tailwind CSS Classes**
- Responsive design with mobile support
- Dark mode support (`dark:` variants)
- Gradient backgrounds for visual appeal
- Smooth transitions (`transition-all duration-300`)

### **Color Scheme**
- **Blue**: Distance, general info
- **Green**: Highest points
- **Cyan**: Lowest points
- **Purple**: Elevation gain
- **Orange**: Hover/Live preview
- **Amber**: Live mode indicator
- **Red**: Clear/delete actions

---

## 🚀 Performance Optimizations

1. **Lazy Marker Creation**: Markers created only when needed
2. **Efficient Re-renders**: UseEffect hooks with proper dependencies
3. **Cleanup on Unmount**: Remove all markers and listeners
4. **Debounced Hover**: Smooth hover interactions
5. **Conditional Rendering**: Only render expanded stats when in Max mode

---

## 🐛 Error Handling

- API quota exceeded → Toast error notification
- Points outside India → Warning dialog
- Unauthorized region → Access denied toast
- Invalid save data → Validation warnings

---

## 📱 Responsive Design

- **Desktop**: Full width bottom bar (optimized)
- **Mobile**: Scales to screen width
- **Tablet**: Adaptive button sizes

---

## 🔄 Component Lifecycle

```
Mount
  ↓ Initialize Elevation Service
  ↓ Create hover marker
  ↓ Setup map click listeners
  ↓
User Interaction
  ↓ Place points
  ↓ Fetch elevation
  ↓ Render graph
  ↓ Interactive features
  ↓
Unmount
  ↓ Remove all markers
  ↓ Clear listeners
  ↓ Close info windows
  ↓ Cleanup state
```

---

## 📝 Key State Variables

| State | Type | Purpose |
|-------|------|---------|
| `points` | Array | Start/End coordinates |
| `markers` | Array | Point A & B markers |
| `elevationData` | Array | Elevation samples |
| `totalDistance` | Number | Path distance in meters |
| `highPoint` | Object | Highest elevation data |
| `lowPoint` | Object | Lowest elevation data |
| `isExpanded` | Boolean | Mini/Max mode toggle |
| `showFullGraph` | Boolean | Fullscreen modal |
| `isHoverEnabled` | Boolean | Live preview toggle |
| `hoverMarker` | Marker | Orange hover marker |
| `clickMarker` | Marker | Purple pinned marker |

---

## 🎯 Use Cases

1. **Hiking Route Planning** - Analyze trail difficulty
2. **Infrastructure Planning** - Assess terrain for construction
3. **Environmental Studies** - Terrain analysis
4. **Transportation** - Road/railway elevation planning
5. **Sports Training** - Route difficulty assessment

---

## 🔗 Integration Points

### **Backend API**
- `POST /api/elevation-profiles` - Save profile
- Authentication via Redux user state

### **Map Service**
- Google Maps JavaScript API
- Google Elevation Service API

### **Analytics**
- `trackToolUsage()` - Usage analytics

---

## ✅ Summary

The Elevation Profile Tool provides a seamless, full-width bottom mini graph experience that allows users to:
- Analyze terrain elevation between two points
- Keep the map fully visible and interactive
- Toggle between Mini (320px), Max (90vh), and Full (fullscreen) modes
- Interact with the graph to explore specific locations
- Save elevation profiles for future reference

**Key Achievement**: Maximum map visibility with powerful elevation analysis capabilities.

---

**Version**: 1.0
**Last Updated**: 2025
**Component**: `ElevationProfileTool.tsx`
