# OptiConnect GIS - Complete Architecture & Data Flow

## 📋 Table of Contents
1. [System Architecture Overview](#system-architecture-overview)
2. [Frontend Architecture](#frontend-architecture)
3. [Backend Architecture](#backend-architecture)
4. [Frontend-Backend Connection](#frontend-backend-connection)
5. [Complete Request Flow](#complete-request-flow)
6. [Component Hierarchy](#component-hierarchy)
7. [State Management Flow](#state-management-flow)
8. [File Dependencies Map](#file-dependencies-map)
9. [API Integration Flow](#api-integration-flow)
10. [Authentication Flow](#authentication-flow)
11. [GIS Tools Workflow](#gis-tools-workflow)
12. [Data Flow Examples](#data-flow-examples)

---

## 🏗️ System Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                           USER BROWSER                               │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                  React Application (Port 3000)             │    │
│  │                                                             │    │
│  │  ┌─────────────────────────────────────────────────────┐  │    │
│  │  │              index.tsx (Entry Point)                │  │    │
│  │  │                       ↓                             │  │    │
│  │  │                   App.tsx                           │  │    │
│  │  │                       ↓                             │  │    │
│  │  │         Context Providers Layer                     │  │    │
│  │  │    ┌──────────┬──────────────┬──────────────┐      │  │    │
│  │  │    │  Theme   │    Auth      │ GoogleMaps   │      │  │    │
│  │  │    └────┬─────┴──────┬───────┴──────┬───────┘      │  │    │
│  │  │         │            │              │              │  │    │
│  │  │         └────────────┼──────────────┘              │  │    │
│  │  │                      ↓                             │  │    │
│  │  │              Redux Store (State)                   │  │    │
│  │  │         ┌────────────┴────────────┐               │  │    │
│  │  │         │                         │               │  │    │
│  │  │    authSlice          mapSlice    notifSlice      │  │    │
│  │  │         │                         │               │  │    │
│  │  │         └────────────┬────────────┘               │  │    │
│  │  │                      ↓                             │  │    │
│  │  │              React Router                          │  │    │
│  │  │         ┌────────────┴────────────┐               │  │    │
│  │  │         │                         │               │  │    │
│  │  │    Public Routes        Protected Routes          │  │    │
│  │  │         │                         │               │  │    │
│  │  │         └────────────┬────────────┘               │  │    │
│  │  │                      ↓                             │  │    │
│  │  │              Page Components                       │  │    │
│  │  │    ┌──────┬──────┬──────┬──────┬──────┐          │  │    │
│  │  │    │Login│Dash  │Map   │Users │Admin │          │  │    │
│  │  │    └──┬───┴───┬──┴───┬──┴───┬──┴───┬──┘          │  │    │
│  │  │       │       │      │      │      │             │  │    │
│  │  │       └───────┴──────┴──────┴──────┘             │  │    │
│  │  │                      ↓                             │  │    │
│  │  │           Child Components Layer                   │  │    │
│  │  │    ┌──────────┬──────────┬──────────┐            │  │    │
│  │  │    │ Common   │  Tools   │  Admin   │            │  │    │
│  │  │    └────┬─────┴────┬─────┴────┬─────┘            │  │    │
│  │  │         │          │          │                  │  │    │
│  │  │         └──────────┴──────────┘                  │  │    │
│  │  │                      ↓                             │  │    │
│  │  │            Service Layer (API Calls)               │  │    │
│  │  │    ┌──────────┬──────────┬──────────┐            │  │    │
│  │  │    │userServ  │gisServ   │authServ  │            │  │    │
│  │  │    └────┬─────┴────┬─────┴────┬─────┘            │  │    │
│  │  │         │          │          │                  │  │    │
│  │  │         └──────────┴──────────┘                  │  │    │
│  │  │                      ↓                             │  │    │
│  │  │              Axios (HTTP Client)                   │  │    │
│  │  │         Intercepts: Add JWT Token                 │  │    │
│  │  └─────────────────────┼─────────────────────────────┘  │    │
│  └────────────────────────┼────────────────────────────────┘    │
└───────────────────────────┼─────────────────────────────────────┘
                            │ HTTPS Request
                            │ Authorization: Bearer <JWT>
                            ↓
┌────────────────────────────────────────────────────────────────────┐
│                   Express Backend (Port 5001)                       │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐ │
│  │                    server.js (Entry)                         │ │
│  │                          ↓                                   │ │
│  │              Express App Configuration                       │ │
│  │         ┌────────────────┴────────────────┐                 │ │
│  │         │                                  │                 │ │
│  │    Middleware Stack               Routes Registration       │ │
│  │         │                                  │                 │ │
│  │    ┌────┴────┐                      ┌──────┴──────┐         │ │
│  │    │ CORS    │                      │   /api/*    │         │ │
│  │    │ Helmet  │                      └──────┬──────┘         │ │
│  │    │ Morgan  │                             │                │ │
│  │    │ JWT Auth│                             ↓                │ │
│  │    │ Validation                    Route Handlers           │ │
│  │    └────┬────┘                ┌──────┬──────┬──────┐        │ │
│  │         │                     │auth  │users │gis   │        │ │
│  │         │                     └───┬──┴───┬──┴───┬──┘        │ │
│  │         │                         │      │      │           │ │
│  │         └─────────────────────────┴──────┴──────┘           │ │
│  │                                   ↓                          │ │
│  │                          Controllers Layer                   │ │
│  │                    (Business Logic Processing)               │ │
│  │         ┌────────────────────────┴────────────┐             │ │
│  │         │                                      │             │ │
│  │    Validate Input                      Execute Logic        │ │
│  │    Check Permissions                   Process Data         │ │
│  │         │                                      │             │ │
│  │         └────────────────────────┬─────────────┘             │ │
│  │                                  ↓                           │ │
│  │                         Database Queries                     │ │
│  │                    MySQL2 with Connection Pool               │ │
│  └────────────────────────────────┼─────────────────────────────┘ │
└────────────────────────────────────┼───────────────────────────────┘
                                     │ SQL Queries
                                     ↓
┌─────────────────────────────────────────────────────────────────────┐
│                    MySQL Database (Port 3306)                        │
│                                                                      │
│  ┌────────────────────────────────────────────────────────────┐    │
│  │                     Database: opticonnect_gis              │    │
│  │                                                             │    │
│  │  ┌─────────────┬─────────────┬─────────────┬────────────┐ │    │
│  │  │   users     │   regions   │   groups    │audit_logs  │ │    │
│  │  └─────────────┴─────────────┴─────────────┴────────────┘ │    │
│  │                                                             │    │
│  │  ┌─────────────────────────────────────────────────────┐  │    │
│  │  │           GIS Tools Tables                          │  │    │
│  │  │  distance_measurements | elevation_profiles         │  │    │
│  │  │  polygon_drawings      | circle_drawings            │  │    │
│  │  │  sector_rf             | infrastructure             │  │    │
│  │  └─────────────────────────────────────────────────────┘  │    │
│  │                                                             │    │
│  │  ┌─────────────────────────────────────────────────────┐  │    │
│  │  │           System Tables                             │  │    │
│  │  │  notifications | bookmarks | search_history         │  │    │
│  │  │  analytics_events | tool_usage_stats                │  │    │
│  │  └─────────────────────────────────────────────────────┘  │    │
│  └────────────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🎨 Frontend Architecture

### File Structure & Connections

```
Frontend/src/
│
├── index.tsx (Entry Point)
│   │
│   ├─→ Renders: <App />
│   ├─→ Imports: React, ReactDOM
│   └─→ Mounts to: #root in public/index.html
│
├── App.tsx (Root Component)
│   │
│   ├─→ Wraps with: <Provider store={store}>
│   ├─→ Wraps with: <PersistGate persistor={persistor}>
│   ├─→ Wraps with: <ThemeProvider>
│   ├─→ Wraps with: <GoogleMapsProvider>
│   ├─→ Wraps with: <AuthProvider>
│   ├─→ Wraps with: <Router>
│   ├─→ Wraps with: <ErrorBoundary>
│   │
│   ├─→ Renders: <NavigationBar />
│   ├─→ Renders: <Routes>
│   │   │
│   │   ├─→ /login → <LoginPage />
│   │   ├─→ /dashboard → <Dashboard /> (Protected)
│   │   ├─→ /map → <MapPage /> (Protected)
│   │   ├─→ /users → <UsersPage /> (Protected: Admin, Manager)
│   │   ├─→ /groups → <GroupsManagement /> (Protected: Admin, Manager)
│   │   ├─→ /admin → <AdminPage /> (Protected: Admin Only)
│   │   ├─→ /analytics → <AnalyticsPage /> (Protected: Admin, Manager)
│   │   ├─→ /gis-data-hub → <GISDataHub /> (Protected)
│   │   └─→ /profile → <UserProfile /> (Protected)
│   │
│   └─→ Renders: <ToastContainer />
│
├── store/ (Redux State Management)
│   │
│   ├── index.ts
│   │   ├─→ Creates: configureStore()
│   │   ├─→ Combines: authSlice, mapSlice, notificationSlice
│   │   ├─→ Configures: redux-persist
│   │   └─→ Exports: store, persistor, useAppDispatch, useAppSelector
│   │
│   ├── authSlice.ts
│   │   ├─→ State: { user, token, isAuthenticated, loading, error }
│   │   ├─→ Actions: login, logout, setUser, setToken
│   │   ├─→ Reducers: Handle state updates
│   │   └─→ Persisted to: localStorage
│   │
│   ├── mapSlice.ts
│   │   ├─→ State: { center, zoom, mapType, markers, activeLayer }
│   │   └─→ Actions: setCenter, setZoom, addMarker, removeMarker
│   │
│   └── notificationSlice.ts
│       ├─→ State: { notifications, unreadCount }
│       └─→ Actions: addNotification, markAsRead, clearAll
│
├── contexts/ (React Context Providers)
│   │
│   ├── ThemeContext.tsx
│   │   ├─→ Provides: theme (light/dark)
│   │   ├─→ Provides: toggleTheme()
│   │   └─→ Persisted to: localStorage
│   │
│   ├── AuthContext.tsx
│   │   ├─→ Syncs with: Redux authSlice
│   │   ├─→ Provides: login(), logout(), register()
│   │   └─→ Handles: Token refresh
│   │
│   └── GoogleMapsContext.tsx
│       ├─→ Loads: Google Maps JavaScript API
│       ├─→ Provides: isLoaded, loadError
│       └─→ Uses: @googlemaps/js-api-loader
│
├── pages/ (Page Components)
│   │
│   ├── LoginPage.tsx
│   │   ├─→ Uses: authService.login()
│   │   ├─→ Dispatches: Redux login action
│   │   ├─→ Navigates to: /dashboard on success
│   │   └─→ Shows: Login form
│   │
│   ├── Dashboard.tsx
│   │   ├─→ Uses: <DashboardLayout />
│   │   ├─→ Renders: <KPICards />
│   │   ├─→ Renders: <UserStatsPanel />
│   │   ├─→ Renders: <SystemHealthMonitor />
│   │   └─→ Fetches: Dashboard data on mount
│   │
│   ├── MapPage.tsx
│   │   ├─→ Uses: GoogleMapsContext
│   │   ├─→ Renders: Google Map
│   │   ├─→ Renders: <MapToolbar />
│   │   ├─→ Renders: <MapControlsPanel />
│   │   ├─→ Renders: Active GIS Tool Component
│   │   │   │
│   │   │   ├─→ <DistanceMeasurementTool />
│   │   │   ├─→ <ElevationProfileTool />
│   │   │   ├─→ <PolygonDrawingTool />
│   │   │   ├─→ <CircleDrawingTool />
│   │   │   ├─→ <SectorRFTool />
│   │   │   └─→ <InfrastructureManagementTool />
│   │   │
│   │   └─→ Manages: Map state, markers, layers
│   │
│   ├── UsersPage.tsx
│   │   ├─→ Renders: <UserManagement />
│   │   ├─→ Fetches: userService.getAllUsers()
│   │   ├─→ CRUD: Create, Update, Delete users
│   │   └─→ Permission: Admin, Manager only
│   │
│   ├── GroupsManagement.tsx
│   │   ├─→ Renders: <GroupsList />
│   │   ├─→ Renders: <GroupForm />
│   │   ├─→ Fetches: groupService.getAllGroups()
│   │   └─→ CRUD: Manage groups and members
│   │
│   ├── AdminPage.tsx
│   │   ├─→ Renders: <AuditLogViewer />
│   │   ├─→ Renders: <RegionRequestManagement />
│   │   ├─→ Renders: <TemporaryAccessManagement />
│   │   ├─→ Renders: <BulkRegionAssignment />
│   │   └─→ Permission: Admin only
│   │
│   ├── AnalyticsPage.tsx
│   │   ├─→ Fetches: analyticsService.getUsageStats()
│   │   ├─→ Renders: Charts (Chart.js, Recharts)
│   │   └─→ Shows: Tool usage, user activity, region stats
│   │
│   └── GISDataHub.tsx
│       ├─→ Renders: <DataHub />
│       ├─→ Handles: File upload (KML, GeoJSON, Shapefile)
│       ├─→ Fetches: dataHubService.getFiles()
│       └─→ CRUD: Upload, Download, Delete files
│
├── components/
│   │
│   ├── common/
│   │   ├── NavigationBar.tsx
│   │   │   ├─→ Reads: Redux authSlice (user, isAuthenticated)
│   │   │   ├─→ Renders: Navigation links based on role
│   │   │   ├─→ Renders: <NotificationBell />
│   │   │   ├─→ Renders: User dropdown menu
│   │   │   └─→ Handles: Logout action
│   │   │
│   │   ├── NotificationDialog.tsx
│   │   │   ├─→ Receives: Props (isOpen, type, title, message)
│   │   │   ├─→ Uses: Headless UI Dialog
│   │   │   └─→ Auto-closes: After timeout
│   │   │
│   │   ├── LoadingStates.tsx
│   │   │   ├─→ Exports: LoadingSpinner, LoadingOverlay, SkeletonLoader
│   │   │   └─→ Uses: Tailwind animations
│   │   │
│   │   └── ErrorBoundary.tsx
│   │       ├─→ Catches: React component errors
│   │       ├─→ Logs: Error to console/service
│   │       └─→ Shows: Fallback UI
│   │
│   ├── tools/ (GIS Tools)
│   │   │
│   │   ├── ElevationProfileTool.tsx
│   │   │   ├─→ State: points, markers, elevationData
│   │   │   ├─→ Uses: google.maps.ElevationService
│   │   │   ├─→ Uses: Chart.js (Line chart)
│   │   │   ├─→ Handles: Click map → Place point
│   │   │   ├─→ Calls: elevationProfileService.create()
│   │   │   ├─→ Sends: POST /api/elevation-profiles
│   │   │   └─→ Shows: Bottom mini graph (h-80) → Max (h-90vh) → Full (modal)
│   │   │
│   │   ├── DistanceMeasurementTool.tsx
│   │   │   ├─→ State: waypoints[], totalDistance
│   │   │   ├─→ Uses: google.maps.geometry.spherical
│   │   │   ├─→ Draws: Polyline on map
│   │   │   ├─→ Calls: distanceMeasurementService.create()
│   │   │   └─→ Sends: POST /api/distance-measurements
│   │   │
│   │   ├── PolygonDrawingTool.tsx
│   │   │   ├─→ State: vertices[], area
│   │   │   ├─→ Uses: google.maps.Polygon
│   │   │   ├─→ Calculates: Area using geometry API
│   │   │   ├─→ Calls: polygonService.create()
│   │   │   └─→ Sends: POST /api/polygon-drawings
│   │   │
│   │   ├── CircleDrawingTool.tsx
│   │   │   ├─→ State: center, radius, area
│   │   │   ├─→ Uses: google.maps.Circle
│   │   │   ├─→ Calculates: Area = π × r²
│   │   │   ├─→ Calls: circleService.create()
│   │   │   └─→ Sends: POST /api/circle-drawings
│   │   │
│   │   ├── SectorRFTool.tsx
│   │   │   ├─→ State: center, azimuth, beamwidth, radius
│   │   │   ├─→ Uses: google.maps.Polygon (arc shape)
│   │   │   ├─→ Calls: sectorRFService.create()
│   │   │   └─→ Sends: POST /api/sector-rf
│   │   │
│   │   └── InfrastructureManagementTool.tsx
│   │       ├─→ State: infrastructureList, selectedType
│   │       ├─→ CRUD: Create, Read, Update, Delete
│   │       ├─→ Calls: infrastructureService
│   │       └─→ Sends: POST /api/infrastructure
│   │
│   ├── dashboard/
│   │   ├── KPICards.tsx
│   │   │   ├─→ Fetches: Dashboard metrics
│   │   │   └─→ Displays: Active users, infrastructure count
│   │   │
│   │   ├── SystemHealthMonitor.tsx
│   │   │   ├─→ Fetches: System status
│   │   │   └─→ Real-time: Updates every 30s
│   │   │
│   │   └── UserStatsPanel.tsx
│   │       ├─→ Fetches: User statistics
│   │       └─→ Charts: Tool usage, activity
│   │
│   ├── admin/
│   │   ├── AuditLogViewer.tsx
│   │   │   ├─→ Fetches: auditService.getLogs()
│   │   │   ├─→ Filters: By user, date, action
│   │   │   └─→ Paginated: 50 logs per page
│   │   │
│   │   ├── RegionRequestManagement.tsx
│   │   │   ├─→ Fetches: regionRequestService.getAll()
│   │   │   ├─→ Actions: Approve, Reject requests
│   │   │   └─→ Updates: Region access instantly
│   │   │
│   │   └── TemporaryAccessManagement.tsx
│   │       ├─→ Fetches: temporaryAccessService.getAll()
│   │       ├─→ Shows: Expiring access warnings
│   │       └─→ Actions: Extend, Revoke access
│   │
│   └── map/
│       ├── MapToolbar.tsx
│       │   ├─→ Buttons: Activate GIS tools
│       │   ├─→ State: activeToolId
│       │   └─→ Emits: onToolSelect(toolId)
│       │
│       ├── MapControlsPanel.tsx
│       │   ├─→ Controls: Zoom, Pan, Tilt, Rotate
│       │   ├─→ Layer toggles
│       │   └─→ Map type selector
│       │
│       └── CoordinatesDisplay.tsx
│           ├─→ Listens: Mouse move on map
│           └─→ Shows: Current lat/lng
│
├── services/ (API Layer)
│   │
│   ├── apiService.ts (Base HTTP Client)
│   │   ├─→ Creates: axios instance
│   │   ├─→ Base URL: http://localhost:5001/api
│   │   ├─→ Interceptor (Request): Add JWT token to headers
│   │   │   const token = localStorage.getItem('token');
│   │   │   config.headers.Authorization = `Bearer ${token}`;
│   │   │
│   │   ├─→ Interceptor (Response): Handle errors globally
│   │   │   if (error.response.status === 401) {
│   │   │     // Logout user
│   │   │     dispatch(logout());
│   │   │   }
│   │   │
│   │   └─→ Exports: api (axios instance)
│   │
│   ├── userService.ts
│   │   ├─→ Imports: api from apiService
│   │   ├─→ getAllUsers() → GET /api/users
│   │   ├─→ getUserById(id) → GET /api/users/:id
│   │   ├─→ createUser(data) → POST /api/users
│   │   ├─→ updateUser(id, data) → PUT /api/users/:id
│   │   ├─→ deleteUser(id) → DELETE /api/users/:id
│   │   └─→ Returns: Promise<ApiResponse>
│   │
│   ├── gisToolsService.ts
│   │   ├─→ distanceMeasurementService
│   │   │   ├─→ create(data) → POST /api/distance-measurements
│   │   │   ├─→ getByUser(userId) → GET /api/distance-measurements/user/:userId
│   │   │   └─→ delete(id) → DELETE /api/distance-measurements/:id
│   │   │
│   │   ├─→ elevationProfileService
│   │   │   ├─→ create(data) → POST /api/elevation-profiles
│   │   │   ├─→ getByUser(userId) → GET /api/elevation-profiles/user/:userId
│   │   │   └─→ delete(id) → DELETE /api/elevation-profiles/:id
│   │   │
│   │   ├─→ polygonService
│   │   ├─→ circleService
│   │   ├─→ sectorRFService
│   │   └─→ infrastructureService
│   │
│   ├── analyticsService.ts
│   │   ├─→ getUsageStats() → GET /api/analytics/usage-stats
│   │   ├─→ getUserActivity() → GET /api/analytics/user-activity
│   │   ├─→ trackToolUsage(data) → POST /api/analytics/track-tool-usage
│   │   └─→ getRegionStats() → GET /api/analytics/region-stats
│   │
│   ├── notificationService.ts
│   │   ├─→ getAll() → GET /api/notifications
│   │   ├─→ getUnreadCount() → GET /api/notifications/unread-count
│   │   ├─→ markAsRead(id) → PUT /api/notifications/:id/read
│   │   └─→ markAllAsRead() → PUT /api/notifications/mark-all-read
│   │
│   └── regionRequestService.ts
│       ├─→ create(data) → POST /api/region-requests
│       ├─→ getAll() → GET /api/region-requests
│       ├─→ approve(id) → PUT /api/region-requests/:id/approve
│       └─→ reject(id) → PUT /api/region-requests/:id/reject
│
├── types/ (TypeScript Definitions)
│   ├── auth.types.ts → User, LoginRequest, AuthState
│   ├── gisTools.types.ts → ElevationProfile, Measurement, etc.
│   └── api.types.ts → ApiResponse, ApiError
│
└── utils/ (Utility Functions)
    ├── indiaBoundaryCheck.ts → isPointInsideIndia()
    ├── regionMapping.ts → isPointInAssignedRegion()
    ├── toast.ts → showToast (wrapper for react-toastify)
    └── formatters.ts → formatDistance(), formatDate()
```

---

## ⚙️ Backend Architecture

### File Structure & Connections

```
Backend/
│
├── server.js (Entry Point)
│   │
│   ├─→ Imports: Express, CORS, MySQL2, dotenv
│   │
│   ├─→ Loads: .env configuration
│   │   const PORT = process.env.PORT || 5001;
│   │   const DB_HOST = process.env.DB_HOST;
│   │
│   ├─→ Creates: Express app
│   │   const app = express();
│   │
│   ├─→ Configures Middleware:
│   │   ├─→ cors({ origin: 'http://localhost:3000' })
│   │   ├─→ helmet() // Security headers
│   │   ├─→ morgan('combined') // HTTP logging
│   │   ├─→ express.json() // Parse JSON body
│   │   ├─→ express.urlencoded() // Parse URL-encoded data
│   │   └─→ rateLimit({ max: 100 }) // Rate limiting
│   │
│   ├─→ Connects: MySQL Database
│   │   const db = require('./src/config/database');
│   │
│   ├─→ Registers: All routes
│   │   app.use('/api/auth', authRoutes);
│   │   app.use('/api/users', userRoutes);
│   │   app.use('/api/regions', regionRoutes);
│   │   app.use('/api/distance-measurements', distanceRoutes);
│   │   app.use('/api/elevation-profiles', elevationRoutes);
│   │   // ... all other routes
│   │
│   ├─→ Registers: Global error handler
│   │   app.use(errorHandler);
│   │
│   └─→ Starts: Server
│       app.listen(PORT, () => {
│         console.log(`Server running on port ${PORT}`);
│       });
│
├── src/config/
│   │
│   ├── database.js
│   │   ├─→ Imports: mysql2/promise
│   │   ├─→ Creates: Connection pool
│   │   │   const pool = mysql.createPool({
│   │   │     host: process.env.DB_HOST,
│   │   │     user: process.env.DB_USER,
│   │   │     password: process.env.DB_PASSWORD,
│   │   │     database: process.env.DB_NAME,
│   │   │     waitForConnections: true,
│   │   │     connectionLimit: 10
│   │   │   });
│   │   └─→ Exports: pool
│   │
│   └── initTables.js
│       ├─→ Imports: pool from database.js
│       ├─→ Contains: All CREATE TABLE queries
│       └─→ Executes: On server startup (if tables don't exist)
│
├── src/middleware/
│   │
│   ├── auth.js (JWT Authentication)
│   │   ├─→ Imports: jsonwebtoken
│   │   │
│   │   ├─→ Function: verifyToken(req, res, next)
│   │   │   1. Get token from header:
│   │   │      const token = req.headers.authorization?.split(' ')[1];
│   │   │   2. Verify token:
│   │   │      jwt.verify(token, process.env.JWT_SECRET);
│   │   │   3. Decode and attach user to request:
│   │   │      req.user = decoded;
│   │   │   4. Call next()
│   │   │
│   │   └─→ Function: checkRole(['Admin', 'Manager'])
│   │       Check if req.user.role is in allowed roles
│   │
│   ├── errorHandler.js
│   │   ├─→ Catches: All errors
│   │   ├─→ Logs: Error to console/file
│   │   ├─→ Returns: Standardized error response
│   │   │   {
│   │   │     success: false,
│   │   │     error: "Error message",
│   │   │     details: "..."
│   │   │   }
│   │   └─→ Status codes: 400, 401, 403, 404, 500
│   │
│   └── performanceTracking.js
│       ├─→ Tracks: Request duration
│       ├─→ Logs: Slow queries (> 2 seconds)
│       └─→ Saves: Performance metrics to analytics
│
├── src/routes/ (API Endpoint Definitions)
│   │
│   ├── auth.routes.js
│   │   ├─→ POST /api/auth/register → authController.register
│   │   ├─→ POST /api/auth/login → authController.login
│   │   ├─→ POST /api/auth/logout → authController.logout
│   │   ├─→ POST /api/auth/verify-email → authController.verifyEmail
│   │   └─→ Validation: express-validator
│   │
│   ├── user.routes.js
│   │   ├─→ All routes protected: verifyToken middleware
│   │   ├─→ GET /api/users → userController.getAll
│   │   ├─→ GET /api/users/:id → userController.getById
│   │   ├─→ POST /api/users → [checkRole(['Admin'])], userController.create
│   │   ├─→ PUT /api/users/:id → userController.update
│   │   ├─→ DELETE /api/users/:id → [checkRole(['Admin'])], userController.delete
│   │   └─→ PUT /api/users/:id/role → [checkRole(['Admin'])], userController.updateRole
│   │
│   ├── distanceMeasurement.routes.js
│   │   ├─→ POST /api/distance-measurements → distanceController.create
│   │   ├─→ GET /api/distance-measurements/user/:userId → distanceController.getByUser
│   │   └─→ DELETE /api/distance-measurements/:id → distanceController.delete
│   │
│   ├── elevationProfile.routes.js
│   │   ├─→ POST /api/elevation-profiles → elevationController.create
│   │   ├─→ GET /api/elevation-profiles/user/:userId → elevationController.getByUser
│   │   └─→ DELETE /api/elevation-profiles/:id → elevationController.delete
│   │
│   ├── region.routes.js
│   │   ├─→ GET /api/regions → regionController.getAll
│   │   ├─→ POST /api/regions → [checkRole(['Admin'])], regionController.create
│   │   ├─→ POST /api/user-regions → regionController.assignUserToRegion
│   │   └─→ GET /api/user-regions/user/:userId → regionController.getUserRegions
│   │
│   ├── notification.routes.js
│   │   ├─→ GET /api/notifications → notificationController.getAll
│   │   ├─→ GET /api/notifications/unread-count → notificationController.getUnreadCount
│   │   ├─→ PUT /api/notifications/:id/read → notificationController.markAsRead
│   │   └─→ POST /api/notifications → notificationController.create
│   │
│   └── analytics.routes.js
│       ├─→ GET /api/analytics/usage-stats → analyticsController.getUsageStats
│       ├─→ POST /api/analytics/track-tool-usage → analyticsController.trackToolUsage
│       └─→ GET /api/analytics/region-stats → analyticsController.getRegionStats
│
├── src/controllers/ (Business Logic)
│   │
│   ├── authController.js
│   │   │
│   │   ├─→ register(req, res)
│   │   │   1. Extract: name, email, password from req.body
│   │   │   2. Validate: Input using express-validator
│   │   │   3. Hash password: bcrypt.hash(password, 10)
│   │   │   4. Create verification token: uuid()
│   │   │   5. Insert user: INSERT INTO users ...
│   │   │   6. Send email: nodemailer (verification link)
│   │   │   7. Return success response
│   │   │
│   │   ├─→ login(req, res)
│   │   │   1. Extract: email, password from req.body
│   │   │   2. Find user: SELECT * FROM users WHERE email = ?
│   │   │   3. Verify password: bcrypt.compare(password, user.password)
│   │   │   4. Check email_verified
│   │   │   5. Generate JWT: jwt.sign({ id, email, role }, SECRET, { expiresIn: '24h' })
│   │   │   6. Update last_login
│   │   │   7. Log audit: INSERT INTO audit_logs
│   │   │   8. Return: { token, user }
│   │   │
│   │   └─→ verifyEmail(req, res)
│   │       1. Extract: token from req.query
│   │       2. Find user: SELECT * FROM users WHERE verification_token = ?
│   │       3. Update: SET email_verified = true
│   │       4. Return success
│   │
│   ├── elevationProfileController.js
│   │   │
│   │   ├─→ create(req, res)
│   │   │   1. Extract: profile_name, start_point, end_point, elevation_data, etc.
│   │   │   2. Validate: req.user.id exists (from JWT middleware)
│   │   │   3. Check region access: isPointInAssignedRegion()
│   │   │   4. Insert: INSERT INTO elevation_profiles ...
│   │   │   5. Log analytics: INSERT INTO tool_usage_stats
│   │   │   6. Log audit: INSERT INTO audit_logs
│   │   │   7. Return: { success: true, data: { id, ... } }
│   │   │
│   │   ├─→ getByUser(req, res)
│   │   │   1. Extract: userId from req.params
│   │   │   2. Verify: req.user.id === userId OR req.user.role === 'Admin'
│   │   │   3. Query: SELECT * FROM elevation_profiles WHERE user_id = ?
│   │   │   4. Return: { success: true, data: [...] }
│   │   │
│   │   └─→ delete(req, res)
│   │       1. Extract: id from req.params
│   │       2. Check ownership: WHERE id = ? AND user_id = ?
│   │       3. Delete: DELETE FROM elevation_profiles WHERE id = ?
│   │       4. Log audit: INSERT INTO audit_logs
│   │       5. Return success
│   │
│   ├── distanceMeasurementController.js
│   │   ├─→ Similar structure to elevationProfileController
│   │   └─→ Handles: Distance measurements CRUD
│   │
│   ├── userController.js
│   │   ├─→ getAll(req, res)
│   │   │   1. Check permission: req.user.role in ['Admin', 'Manager']
│   │   │   2. Query: SELECT id, name, email, role FROM users
│   │   │   3. Join: Get user regions
│   │   │   4. Return: { success: true, data: [...] }
│   │   │
│   │   ├─→ create(req, res)
│   │   │   1. Check permission: Admin only
│   │   │   2. Hash password
│   │   │   3. Insert user
│   │   │   4. Assign default region
│   │   │   5. Log audit
│   │   │   6. Send welcome email
│   │   │   7. Return created user
│   │   │
│   │   └─→ update(req, res)
│   │       1. Validate ownership or Admin
│   │       2. Update user fields
│   │       3. Log audit
│   │       4. Return updated user
│   │
│   ├── regionController.js
│   │   ├─→ getAll() → All regions with hierarchy
│   │   ├─→ assignUserToRegion() → Grant region access
│   │   └─→ getUserRegions() → Get user's accessible regions
│   │
│   ├── notificationController.js
│   │   ├─→ getAll() → User's notifications
│   │   ├─→ getUnreadCount() → Count unread
│   │   └─→ markAsRead() → Update notification status
│   │
│   └── analyticsController.js
│       ├─→ getUsageStats() → Tool usage statistics
│       ├─→ trackToolUsage() → Log tool usage
│       └─→ getRegionStats() → Region-wise analytics
│
└── src/utils/
    ├── jwt.js
    │   ├─→ generateToken(payload) → jwt.sign()
    │   ├─→ verifyToken(token) → jwt.verify()
    │   └─→ refreshToken(oldToken) → Generate new token
    │
    ├── bcrypt.js
    │   ├─→ hashPassword(password) → bcrypt.hash()
    │   └─→ comparePassword(password, hash) → bcrypt.compare()
    │
    └── temporaryAccessCleanup.js
        ├─→ Runs: Every 1 hour (cron job)
        ├─→ Finds: Expired temporary access
        ├─→ Updates: SET is_active = false WHERE expires_at < NOW()
        └─→ Sends: Notification to affected users
```

---

## 🔗 Frontend-Backend Connection

### Complete Request-Response Flow

```
┌─────────────────────────────────────────────────────────────────────┐
│                      USER INTERACTION                                │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  1. USER ACTION                                                      │
│     Example: Click "Save Elevation Profile" button                  │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  2. COMPONENT (ElevationProfileTool.tsx)                            │
│                                                                      │
│     const handleSave = async () => {                                │
│       const profile = {                                             │
│         profile_name: name,                                         │
│         start_point: points[0],                                     │
│         end_point: points[1],                                       │
│         elevation_data: elevationData,                              │
│         total_distance: totalDistance,                              │
│         max_elevation: highPoint.elevation,                         │
│         min_elevation: lowPoint.elevation                           │
│       };                                                            │
│                                                                      │
│       // Call service layer                                         │
│       const result = await elevationProfileService.create(profile); │
│     };                                                              │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  3. SERVICE LAYER (elevationProfileService.ts)                      │
│                                                                      │
│     create: async (profileData) => {                                │
│       // Service layer prepares the request                         │
│       return await api.post('/elevation-profiles', profileData);    │
│     }                                                               │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  4. API SERVICE (apiService.ts) - Request Interceptor              │
│                                                                      │
│     axios.interceptors.request.use((config) => {                    │
│       // Get JWT token from localStorage or Redux                   │
│       const token = localStorage.getItem('token');                  │
│                                                                      │
│       // Add token to Authorization header                          │
│       if (token) {                                                  │
│         config.headers.Authorization = `Bearer ${token}`;           │
│       }                                                             │
│                                                                      │
│       // Add other headers                                          │
│       config.headers['Content-Type'] = 'application/json';          │
│                                                                      │
│       return config;                                                │
│     });                                                             │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓ HTTP REQUEST
┌─────────────────────────────────────────────────────────────────────┐
│                        NETWORK LAYER                                 │
│                                                                      │
│  POST http://localhost:5001/api/elevation-profiles                  │
│                                                                      │
│  Headers:                                                           │
│    Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...    │
│    Content-Type: application/json                                   │
│                                                                      │
│  Body:                                                              │
│    {                                                                │
│      "profile_name": "Mumbai to Pune Trail",                        │
│      "start_point": { "lat": 19.0760, "lng": 72.8777 },            │
│      "end_point": { "lat": 18.5204, "lng": 73.8567 },              │
│      "elevation_data": [...],                                       │
│      "total_distance": 148500,                                      │
│      "max_elevation": 680.5,                                        │
│      "min_elevation": 14.3                                          │
│    }                                                                │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  5. EXPRESS SERVER (server.js)                                      │
│                                                                      │
│     ┌──────────────────────────────────────────────────┐           │
│     │  MIDDLEWARE STACK (Executes in order)            │           │
│     │                                                   │           │
│     │  1. CORS Middleware                              │           │
│     │     ├─→ Check origin: http://localhost:3000      │           │
│     │     └─→ Allow request                            │           │
│     │                                                   │           │
│     │  2. Helmet (Security Headers)                    │           │
│     │     └─→ Add security headers                     │           │
│     │                                                   │           │
│     │  3. Morgan (Logging)                             │           │
│     │     └─→ Log: POST /api/elevation-profiles        │           │
│     │                                                   │           │
│     │  4. Body Parser                                  │           │
│     │     └─→ Parse JSON body                          │           │
│     │                                                   │           │
│     │  5. Rate Limiter                                 │           │
│     │     └─→ Check request count (100 per 15 min)     │           │
│     │                                                   │           │
│     │  6. JWT Auth Middleware (auth.js)                │           │
│     │     ├─→ Extract token from header                │           │
│     │     ├─→ Verify: jwt.verify(token, JWT_SECRET)    │           │
│     │     ├─→ Decode payload: { id, email, role }      │           │
│     │     ├─→ Attach to req.user                       │           │
│     │     └─→ Call next()                              │           │
│     └──────────────────────────────────────────────────┘           │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  6. ROUTE HANDLER (elevationProfile.routes.js)                      │
│                                                                      │
│     router.post(                                                    │
│       '/elevation-profiles',                                        │
│       verifyToken,                    // Middleware: Check JWT      │
│       [                                                             │
│         body('profile_name').notEmpty(), // Validation             │
│         body('start_point').isObject(),                             │
│         body('end_point').isObject()                                │
│       ],                                                            │
│       elevationProfileController.create  // Controller             │
│     );                                                              │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  7. CONTROLLER (elevationProfileController.js)                      │
│                                                                      │
│     create: async (req, res) => {                                   │
│       try {                                                         │
│         // 1. Extract data                                          │
│         const {                                                     │
│           profile_name,                                             │
│           start_point,                                              │
│           end_point,                                                │
│           elevation_data,                                           │
│           total_distance,                                           │
│           max_elevation,                                            │
│           min_elevation,                                            │
│           notes                                                     │
│         } = req.body;                                               │
│                                                                      │
│         const userId = req.user.id; // From JWT middleware          │
│                                                                      │
│         // 2. Validate region access                                │
│         const hasAccess = await checkRegionAccess(                  │
│           userId,                                                   │
│           start_point,                                              │
│           end_point                                                 │
│         );                                                          │
│                                                                      │
│         if (!hasAccess) {                                           │
│           return res.status(403).json({                             │
│             success: false,                                         │
│             error: 'Access denied to this region'                   │
│           });                                                       │
│         }                                                           │
│                                                                      │
│         // 3. Insert into database                                  │
│         const [result] = await pool.execute(                        │
│           `INSERT INTO elevation_profiles                           │
│            (user_id, profile_name, start_point, end_point,          │
│             elevation_data, total_distance, max_elevation,          │
│             min_elevation, notes)                                   │
│            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,                     │
│           [                                                         │
│             userId,                                                 │
│             profile_name,                                           │
│             JSON.stringify(start_point),                            │
│             JSON.stringify(end_point),                              │
│             JSON.stringify(elevation_data),                         │
│             total_distance,                                         │
│             max_elevation,                                          │
│             min_elevation,                                          │
│             notes || null                                           │
│           ]                                                         │
│         );                                                          │
│                                                                      │
│         const profileId = result.insertId;                          │
│                                                                      │
│         // 4. Log analytics                                         │
│         await pool.execute(                                         │
│           `INSERT INTO tool_usage_stats                             │
│            (user_id, tool_name, data_saved)                         │
│            VALUES (?, 'elevation_profile', true)`,                  │
│           [userId]                                                  │
│         );                                                          │
│                                                                      │
│         // 5. Log audit                                             │
│         await pool.execute(                                         │
│           `INSERT INTO audit_logs                                   │
│            (user_id, action, resource_type, resource_id)            │
│            VALUES (?, 'CREATE', 'elevation_profile', ?)`,           │
│           [userId, profileId]                                       │
│         );                                                          │
│                                                                      │
│         // 6. Return success response                               │
│         res.status(201).json({                                      │
│           success: true,                                            │
│           message: 'Elevation profile created successfully',        │
│           data: {                                                   │
│             id: profileId,                                          │
│             profile_name,                                           │
│             created_at: new Date()                                  │
│           }                                                         │
│         });                                                         │
│                                                                      │
│       } catch (error) {                                             │
│         console.error('Error creating profile:', error);            │
│         res.status(500).json({                                      │
│           success: false,                                           │
│           error: 'Internal server error'                            │
│         });                                                         │
│       }                                                             │
│     }                                                               │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  8. DATABASE (MySQL)                                                 │
│                                                                      │
│     ┌─────────────────────────────────────────────────────┐        │
│     │  Execute SQL Queries:                               │        │
│     │                                                      │        │
│     │  1. INSERT INTO elevation_profiles...               │        │
│     │     → New record inserted, ID = 42                  │        │
│     │                                                      │        │
│     │  2. INSERT INTO tool_usage_stats...                 │        │
│     │     → Usage logged                                  │        │
│     │                                                      │        │
│     │  3. INSERT INTO audit_logs...                       │        │
│     │     → Audit trail created                           │        │
│     │                                                      │        │
│     │  COMMIT TRANSACTION                                 │        │
│     └─────────────────────────────────────────────────────┘        │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓ RESPONSE
┌─────────────────────────────────────────────────────────────────────┐
│  9. HTTP RESPONSE                                                    │
│                                                                      │
│     Status: 201 Created                                             │
│                                                                      │
│     Body:                                                           │
│     {                                                               │
│       "success": true,                                              │
│       "message": "Elevation profile created successfully",          │
│       "data": {                                                     │
│         "id": 42,                                                   │
│         "profile_name": "Mumbai to Pune Trail",                     │
│         "created_at": "2025-01-29T10:30:00.000Z"                    │
│       }                                                             │
│     }                                                               │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  10. API SERVICE - Response Interceptor (apiService.ts)             │
│                                                                      │
│      axios.interceptors.response.use(                               │
│        (response) => {                                              │
│          // Success response                                        │
│          return response;                                           │
│        },                                                           │
│        (error) => {                                                 │
│          // Error handling                                          │
│          if (error.response.status === 401) {                       │
│            // Token expired, logout user                            │
│            dispatch(logout());                                      │
│            navigate('/login');                                      │
│          }                                                          │
│          return Promise.reject(error);                              │
│        }                                                            │
│      );                                                             │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  11. SERVICE LAYER RETURNS (elevationProfileService.ts)             │
│                                                                      │
│      // Service returns response data                               │
│      return response.data;                                          │
│      // { success: true, message: "...", data: {...} }              │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  12. COMPONENT RECEIVES RESPONSE (ElevationProfileTool.tsx)         │
│                                                                      │
│      const result = await elevationProfileService.create(profile);  │
│                                                                      │
│      if (result.success) {                                          │
│        // Show success toast                                        │
│        showToast.success('✓ Elevation profile saved!');             │
│                                                                      │
│        // Track analytics                                           │
│        trackToolUsage({                                             │
│          toolName: 'elevation-profile',                             │
│          userId: user.id,                                           │
│          duration: Date.now() - startTime                           │
│        });                                                          │
│                                                                      │
│        // Clear all markers and data                                │
│        clearAll();                                                  │
│                                                                      │
│        // Close save dialog                                         │
│        setShowSaveDialog(false);                                    │
│      }                                                              │
└───────────────────────────┬─────────────────────────────────────────┘
                            │
                            ↓
┌─────────────────────────────────────────────────────────────────────┐
│  13. UI UPDATE                                                       │
│                                                                      │
│      ┌─────────────────────────────────────────────┐               │
│      │  Toast Notification appears:                │               │
│      │  ┌────────────────────────────────────┐    │               │
│      │  │ ✓ Elevation profile saved!         │    │               │
│      │  └────────────────────────────────────┘    │               │
│      │                                             │               │
│      │  Map markers cleared                        │               │
│      │  Graph reset to initial state               │               │
│      │  Save dialog closed                         │               │
│      │  User can create new profile                │               │
│      └─────────────────────────────────────────────┘               │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Complete Request Flow (Detailed)

### Example: User Login Flow

```
┌────────────────────────────────────────────────────────────┐
│  STEP 1: User enters credentials and clicks "Login"       │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│  STEP 2: LoginPage.tsx                                     │
│                                                             │
│  const handleLogin = async (e) => {                        │
│    e.preventDefault();                                     │
│    setLoading(true);                                       │
│                                                             │
│    try {                                                   │
│      const credentials = { email, password };              │
│      const response = await authService.login(credentials);│
│                                                             │
│      // If successful, dispatch Redux action               │
│      dispatch(loginSuccess({                               │
│        user: response.user,                                │
│        token: response.token                               │
│      }));                                                  │
│                                                             │
│      // Navigate to dashboard                              │
│      navigate('/dashboard');                               │
│                                                             │
│    } catch (error) {                                       │
│      setError(error.message);                              │
│    } finally {                                             │
│      setLoading(false);                                    │
│    }                                                       │
│  };                                                        │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│  STEP 3: authService.login()                               │
│                                                             │
│  login: async (credentials) => {                           │
│    const response = await api.post('/auth/login', {        │
│      email: credentials.email,                             │
│      password: credentials.password                        │
│    });                                                     │
│    return response.data;                                   │
│  }                                                         │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓ POST /api/auth/login
┌────────────────────────────────────────────────────────────┐
│  STEP 4: Express Server → auth.routes.js                   │
│                                                             │
│  router.post('/login',                                     │
│    [                                                       │
│      body('email').isEmail(),                              │
│      body('password').notEmpty()                           │
│    ],                                                      │
│    authController.login                                    │
│  );                                                        │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│  STEP 5: authController.login()                            │
│                                                             │
│  1. Validate input                                         │
│  2. Query: SELECT * FROM users WHERE email = ?             │
│  3. Check if user exists                                   │
│  4. Verify: bcrypt.compare(password, user.password)        │
│  5. Check: email_verified === true                         │
│  6. Check: is_active === true                              │
│  7. Generate JWT:                                          │
│     const token = jwt.sign(                                │
│       { id: user.id, email: user.email, role: user.role }, │
│       JWT_SECRET,                                          │
│       { expiresIn: '24h' }                                 │
│     );                                                     │
│  8. Update: last_login = NOW()                             │
│  9. Log audit: INSERT INTO audit_logs                      │
│  10. Return:                                               │
│      res.json({                                            │
│        success: true,                                      │
│        token: token,                                       │
│        user: {                                             │
│          id: user.id,                                      │
│          name: user.name,                                  │
│          email: user.email,                                │
│          role: user.role                                   │
│        }                                                   │
│      });                                                   │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓ Response
┌────────────────────────────────────────────────────────────┐
│  STEP 6: Frontend receives response                        │
│                                                             │
│  Response:                                                 │
│  {                                                         │
│    "success": true,                                        │
│    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",     │
│    "user": {                                               │
│      "id": 1,                                              │
│      "name": "John Doe",                                   │
│      "email": "john@example.com",                          │
│      "role": "Admin"                                       │
│    }                                                       │
│  }                                                         │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│  STEP 7: Redux Store Update (authSlice)                    │
│                                                             │
│  dispatch(loginSuccess({                                   │
│    user: response.user,                                    │
│    token: response.token                                   │
│  }));                                                      │
│                                                             │
│  Redux State:                                              │
│  {                                                         │
│    auth: {                                                 │
│      isAuthenticated: true,                                │
│      user: { id: 1, name: "John Doe", role: "Admin" },    │
│      token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",     │
│      loading: false,                                       │
│      error: null                                           │
│    }                                                       │
│  }                                                         │
│                                                             │
│  Redux Persist saves to localStorage                       │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│  STEP 8: Navigate to Dashboard                             │
│                                                             │
│  navigate('/dashboard');                                   │
│                                                             │
│  React Router:                                             │
│  1. Checks route: /dashboard                               │
│  2. Checks ProtectedRoute wrapper                          │
│  3. Verifies: isAuthenticated === true (from Redux)        │
│  4. Renders: <Dashboard />                                 │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│  STEP 9: Dashboard Loads                                   │
│                                                             │
│  useEffect(() => {                                         │
│    // Fetch dashboard data                                 │
│    fetchDashboardData();                                   │
│  }, []);                                                   │
│                                                             │
│  fetchDashboardData() {                                    │
│    // All subsequent API calls now include JWT token       │
│    // in Authorization header (added by axios interceptor) │
│    dashboardService.getKPIData();                          │
│    dashboardService.getUserStats();                        │
│    dashboardService.getRecentActivity();                   │
│  }                                                         │
└────────────────────┬───────────────────────────────────────┘
                     │
                     ↓
┌────────────────────────────────────────────────────────────┐
│  STEP 10: NavigationBar Updates                            │
│                                                             │
│  const { user, isAuthenticated } = useAppSelector(         │
│    (state) => state.auth                                   │
│  );                                                        │
│                                                             │
│  {isAuthenticated && (                                     │
│    <>                                                      │
│      <Link to="/dashboard">Dashboard</Link>                │
│      <Link to="/map">Map</Link>                            │
│      {user.role === 'Admin' && (                           │
│        <Link to="/admin">Admin</Link>                      │
│      )}                                                    │
│      <UserDropdown user={user} />                          │
│    </>                                                     │
│  )}                                                        │
└────────────────────────────────────────────────────────────┘
```

---

## 🌳 Component Hierarchy

### Map Page Component Tree

```
<MapPage>
│
├─→ <GoogleMapsProvider>
│   │
│   └─→ Google Maps API loaded
│
├─→ <div id="map-container">
│   │
│   └─→ Google Map instance rendered
│
├─→ <NavigationBar />
│
├─→ <MapToolbar>
│   │
│   ├─→ <ToolButton tool="distance" />
│   ├─→ <ToolButton tool="elevation" />
│   ├─→ <ToolButton tool="polygon" />
│   ├─→ <ToolButton tool="circle" />
│   ├─→ <ToolButton tool="sector" />
│   └─→ <ToolButton tool="infrastructure" />
│
├─→ <MapControlsPanel>
│   │
│   ├─→ <ZoomControls />
│   ├─→ <MapTypeSelector />
│   ├─→ <LayerToggle />
│   └─→ <MapSettings />
│
├─→ <CoordinatesDisplay lat={lat} lng={lng} />
│
├─→ <MapSearchBox>
│   │
│   └─→ <Autocomplete /> (Google Places)
│
└─→ Active GIS Tool (Conditional)
    │
    ├─→ {activeTool === 'elevation' && (
    │     <ElevationProfileTool
    │       map={map}
    │       onSave={handleSave}
    │       onClose={handleClose}
    │     />
    │   )}
    │
    ├─→ {activeTool === 'distance' && (
    │     <DistanceMeasurementTool
    │       map={map}
    │       onSave={handleSave}
    │       onClose={handleClose}
    │     />
    │   )}
    │
    └─→ ... other tools
```

### Dashboard Component Tree

```
<Dashboard>
│
├─→ <DashboardLayout>
│   │
│   ├─→ <Header>
│   │   │
│   │   ├─→ <PageTitle title="Dashboard" />
│   │   └─→ <Breadcrumb />
│   │
│   └─→ <Main>
│       │
│       ├─→ <KPICards>
│       │   │
│       │   ├─→ <KPICard
│       │   │     title="Active Users"
│       │   │     value={activeUsers}
│       │   │     icon={UsersIcon}
│       │   │     trend={+12}
│       │   │   />
│       │   │
│       │   ├─→ <KPICard
│       │   │     title="Total Infrastructure"
│       │   │     value={infraCount}
│       │   │     icon={TowerIcon}
│       │   │     trend={+5}
│       │   │   />
│       │   │
│       │   └─→ <KPICard
│       │         title="System Health"
│       │         value="Excellent"
│       │         icon={HealthIcon}
│       │       />
│       │
│       ├─→ <div className="grid grid-cols-2 gap-4">
│       │   │
│       │   ├─→ <UserStatsPanel>
│       │   │   │
│       │   │   ├─→ <Chart type="bar" data={userStats} />
│       │   │   └─→ <UserTable data={topUsers} />
│       │   │
│       │   └─→ <SystemHealthMonitor>
│       │       │
│       │       ├─→ <StatusIndicator status="healthy" />
│       │       ├─→ <MetricChart data={metrics} />
│       │       └─→ <AlertsList alerts={alerts} />
│       │
│       ├─→ <RecentActivityFeed>
│       │   │
│       │   └─→ {activities.map(activity => (
│       │         <ActivityItem key={activity.id} {...activity} />
│       │       ))}
│       │
│       └─→ <QuickActions>
│           │
│           ├─→ <ActionButton icon={MapIcon} to="/map" />
│           ├─→ <ActionButton icon={UsersIcon} to="/users" />
│           └─→ <ActionButton icon={ReportIcon} to="/analytics" />
│
└─→ <Footer />
```

---

## 🔐 State Management Flow

### Redux Store Architecture

```
Redux Store
│
├─→ authSlice
│   │
│   ├─→ State:
│   │   {
│   │     user: {
│   │       id: number,
│   │       name: string,
│   │       email: string,
│   │       role: 'Admin' | 'Manager' | 'Technician' | 'User'
│   │     },
│   │     token: string,
│   │     isAuthenticated: boolean,
│   │     loading: boolean,
│   │     error: string | null
│   │   }
│   │
│   ├─→ Actions:
│   │   ├─→ loginSuccess(payload) → Set user + token
│   │   ├─→ logout() → Clear user + token
│   │   ├─→ setUser(user) → Update user data
│   │   └─→ setError(error) → Set error message
│   │
│   └─→ Persistence:
│       localStorage.setItem('auth', JSON.stringify(state))
│
├─→ mapSlice
│   │
│   ├─→ State:
│   │   {
│   │     center: { lat: number, lng: number },
│   │     zoom: number,
│   │     mapType: 'roadmap' | 'satellite' | 'terrain',
│   │     markers: Array<Marker>,
│   │     activeLayer: string | null,
│   │     activeTool: string | null
│   │   }
│   │
│   ├─→ Actions:
│   │   ├─→ setCenter(lat, lng)
│   │   ├─→ setZoom(zoom)
│   │   ├─→ addMarker(marker)
│   │   ├─→ removeMarker(id)
│   │   ├─→ setActiveLayer(layerId)
│   │   └─→ setActiveTool(toolId)
│   │
│   └─→ Persistence: No (session only)
│
└─→ notificationSlice
    │
    ├─→ State:
    │   {
    │     notifications: Array<{
    │       id: number,
    │       title: string,
    │       message: string,
    │       type: 'info' | 'success' | 'warning' | 'error',
    │       isRead: boolean,
    │       createdAt: Date
    │     }>,
    │     unreadCount: number
    │   }
    │
    ├─→ Actions:
    │   ├─→ addNotification(notification)
    │   ├─→ markAsRead(id)
    │   ├─→ markAllAsRead()
    │   ├─→ removeNotification(id)
    │   └─→ setUnreadCount(count)
    │
    └─→ Persistence: No (fetched from backend)
```

### State Update Flow

```
Component Dispatches Action
          │
          ↓
   Redux Action Creator
          │
          ↓
      Reducer
          │
          ├─→ Updates State
          │
          └─→ Redux Persist (if configured)
                   │
                   ↓
             localStorage
                   │
                   ↓
     All Connected Components Re-render
          │
          ├─→ NavigationBar sees new user data
          ├─→ ProtectedRoute sees isAuthenticated
          └─→ Dashboard sees user role
```

---

## 📂 File Dependencies Map

### Frontend Dependencies

```
index.tsx
  ├─→ imports: React, ReactDOM
  ├─→ imports: App from './App'
  └─→ renders: <App />

App.tsx
  ├─→ imports: Provider from 'react-redux'
  ├─→ imports: store from './store'
  ├─→ imports: Router, Routes, Route from 'react-router-dom'
  ├─→ imports: ThemeProvider from './contexts/ThemeContext'
  ├─→ imports: AuthProvider from './contexts/AuthContext'
  ├─→ imports: GoogleMapsProvider from './contexts/GoogleMapsContext'
  ├─→ imports: NavigationBar from './components/common/NavigationBar'
  ├─→ imports: All page components
  └─→ wraps: <Provider><Router><ThemeProvider>...

store/index.ts
  ├─→ imports: configureStore from '@reduxjs/toolkit'
  ├─→ imports: authSlice from './authSlice'
  ├─→ imports: mapSlice from './mapSlice'
  ├─→ imports: persistStore from 'redux-persist'
  └─→ exports: store, persistor, hooks

store/authSlice.ts
  ├─→ imports: createSlice from '@reduxjs/toolkit'
  └─→ exports: authSlice, actions, reducer

MapPage.tsx
  ├─→ imports: useGoogleMaps from '../contexts/GoogleMapsContext'
  ├─→ imports: useAppSelector from '../store'
  ├─→ imports: MapToolbar from '../components/map/MapToolbar'
  ├─→ imports: ElevationProfileTool from '../components/tools/ElevationProfileTool'
  └─→ imports: gisToolsService from '../services/gisToolsService'

ElevationProfileTool.tsx
  ├─→ imports: React, useState, useEffect from 'react'
  ├─→ imports: Chart.js components
  ├─→ imports: elevationProfileService from '../services/gisToolsService'
  ├─→ imports: showToast from '../utils/toast'
  ├─→ imports: isPointInsideIndia from '../utils/indiaBoundaryCheck'
  └─→ imports: isPointInAssignedRegion from '../utils/regionMapping'

services/gisToolsService.ts
  ├─→ imports: api from './apiService'
  └─→ exports: elevationProfileService, distanceService, etc.

services/apiService.ts
  ├─→ imports: axios from 'axios'
  ├─→ creates: axios instance with baseURL
  ├─→ adds: request interceptor (JWT token)
  ├─→ adds: response interceptor (error handling)
  └─→ exports: api instance
```

### Backend Dependencies

```
server.js
  ├─→ imports: express
  ├─→ imports: cors
  ├─→ imports: helmet
  ├─→ imports: morgan
  ├─→ imports: dotenv
  ├─→ imports: all routes from './src/routes/'
  ├─→ imports: errorHandler from './src/middleware/errorHandler'
  ├─→ imports: db from './src/config/database'
  └─→ starts: HTTP server on port 5001

src/config/database.js
  ├─→ imports: mysql2/promise
  ├─→ creates: connection pool
  └─→ exports: pool

src/routes/elevationProfile.routes.js
  ├─→ imports: express.Router
  ├─→ imports: verifyToken from '../middleware/auth'
  ├─→ imports: elevationProfileController from '../controllers/elevationProfileController'
  ├─→ defines: POST /elevation-profiles
  └─→ exports: router

src/controllers/elevationProfileController.js
  ├─→ imports: pool from '../config/database'
  ├─→ imports: bcrypt, jwt from '../utils/'
  ├─→ defines: create(), getByUser(), delete()
  └─→ exports: controller object

src/middleware/auth.js
  ├─→ imports: jwt from 'jsonwebtoken'
  ├─→ defines: verifyToken(req, res, next)
  ├─→ defines: checkRole(roles)
  └─→ exports: verifyToken, checkRole
```

---

## 🔗 API Integration Flow

### Service Layer Pattern

```
Component
    │
    │ Calls service method
    │
    ↓
Service Layer (elevationProfileService.ts)
    │
    │ Prepares request
    │ - Format data
    │ - Add parameters
    │
    ↓
API Client (apiService.ts)
    │
    │ Request Interceptor
    │ - Add JWT token
    │ - Add headers
    │
    ↓
HTTP Request
    │
    ↓
Backend API
    │
    ↓
HTTP Response
    │
    ↓
API Client
    │
    │ Response Interceptor
    │ - Check for errors
    │ - Handle 401 (logout)
    │
    ↓
Service Layer
    │
    │ Extract data
    │
    ↓
Component
    │
    │ Update UI
    │ - Show toast
    │ - Update state
    │ - Re-render
```

---

## 🎯 GIS Tools Workflow

### Elevation Profile Tool - Complete Flow

```
1. User clicks "Elevation Profile" in MapToolbar
       ↓
2. MapPage sets activeToolId = 'elevation'
       ↓
3. <ElevationProfileTool /> component renders (bottom mini bar)
       ↓
4. Component initializes:
   - Creates google.maps.ElevationService()
   - Creates hover marker
   - Adds map click listener
       ↓
5. User clicks map → Point A placed
   - Check: isPointInsideIndia(lat, lng)
   - Check: isPointInAssignedRegion(lat, lng, user)
   - Create green marker with label "A"
   - Add to state: points[0] = {lat, lng}
       ↓
6. User clicks map → Point B placed
   - Same checks as Point A
   - Create red marker with label "B"
   - Add to state: points[1] = {lat, lng}
   - Draw blue polyline between A and B
       ↓
7. Calculate distance:
   - google.maps.geometry.spherical.computeDistanceBetween()
   - Display in stats: "720.01 km"
       ↓
8. Fetch elevation data:
   - Create path request: { path: [A, B], samples: 100 }
   - Call: elevationService.getElevationAlongPath()
   - Receive: 100 elevation points
       ↓
9. Process elevation data:
   - Calculate distance for each point
   - Find highest point (H marker - green)
   - Find lowest point (L marker - blue)
   - Calculate elevation gain
   - Calculate elevation loss
       ↓
10. Render Chart.js graph in bottom bar:
    - X-axis: Distance from start
    - Y-axis: Elevation (meters)
    - Blue line with area fill
    - High/low points highlighted
        ↓
11. User hovers over graph:
    - Get hovered data point index
    - Extract lat/lng for that point
    - Place orange hover marker on map
    - Show info window with elevation
    - Pan map to location (optional)
        ↓
12. User clicks graph point:
    - Remove old pinned marker (if any)
    - Create purple pinned marker
    - Show persistent info window
    - Pan map to location
        ↓
13. User clicks "Max" button:
    - Expand bottom bar: h-80 → h-90vh
    - Show detailed statistics grid
    - Larger graph for better analysis
        ↓
14. User clicks "Full" button:
    - Open fullscreen modal
    - Immersive graph experience
    - Same interactivity as mini mode
        ↓
15. User clicks "Save":
    - Show save dialog
    - User enters name and description
    - Call: elevationProfileService.create(profile)
        ↓
16. POST /api/elevation-profiles:
    - Backend validates JWT token
    - Check region access
    - Insert into database
    - Log analytics
    - Log audit trail
    - Return success response
        ↓
17. Frontend receives response:
    - Show success toast
    - Track analytics
    - Clear all markers
    - Clear graph
    - Reset state
    - Close dialog
        ↓
18. User can start new profile or close tool
```

---

## 📊 Data Flow Examples

### Example 1: Create User Flow

```
Admin User                NavigationBar             UsersPage              UserManagement          userService              Backend                 Database
    │                          │                       │                       │                       │                        │                        │
    │  Click "Users"           │                       │                       │                       │                        │                        │
    │─────────────────────────>│                       │                       │                       │                        │                        │
    │                          │  Navigate /users      │                       │                       │                        │                        │
    │                          │──────────────────────>│                       │                       │                        │                        │
    │                          │                       │  Render               │                       │                        │                        │
    │                          │                       │──────────────────────>│                       │                        │                        │
    │                          │                       │                       │  Fetch users          │                        │                        │
    │                          │                       │                       │──────────────────────>│  GET /api/users        │                        │
    │                          │                       │                       │                       │───────────────────────>│  SELECT * FROM users   │
    │                          │                       │                       │                       │                        │───────────────────────>│
    │                          │                       │                       │                       │                        │  Return rows           │
    │                          │                       │                       │                       │                        │<───────────────────────│
    │                          │                       │                       │                       │  Return users array    │                        │
    │                          │                       │                       │<──────────────────────│<───────────────────────│                        │
    │                          │                       │                       │  Show user list       │                        │                        │
    │                          │                       │<──────────────────────│                       │                        │                        │
    │                          │                       │                       │                       │                        │                        │
    │  Click "Add User"        │                       │                       │                       │                        │                        │
    │──────────────────────────────────────────────────────────────────────────>│                       │                        │                        │
    │                          │                       │                       │  Show form modal      │                        │                        │
    │                          │                       │<──────────────────────│                       │                        │                        │
    │                          │                       │                       │                       │                        │                        │
    │  Fill form & submit      │                       │                       │                       │                        │                        │
    │──────────────────────────────────────────────────────────────────────────>│                       │                        │                        │
    │                          │                       │                       │  Validate inputs      │                        │                        │
    │                          │                       │                       │  createUser(data)     │                        │                        │
    │                          │                       │                       │──────────────────────>│  POST /api/users       │                        │
    │                          │                       │                       │                       │───────────────────────>│  Hash password         │
    │                          │                       │                       │                       │                        │  INSERT INTO users     │
    │                          │                       │                       │                       │                        │───────────────────────>│
    │                          │                       │                       │                       │                        │  Return insertId       │
    │                          │                       │                       │                       │                        │<───────────────────────│
    │                          │                       │                       │                       │                        │  Send welcome email    │
    │                          │                       │                       │                       │                        │  Log audit             │
    │                          │                       │                       │                       │  Return user object    │                        │
    │                          │                       │                       │<──────────────────────│<───────────────────────│                        │
    │                          │                       │                       │  Show success toast   │                        │                        │
    │                          │                       │<──────────────────────│  Refresh user list    │                        │                        │
    │  "User created!"         │                       │                       │                       │                        │                        │
    │<─────────────────────────────────────────────────────────────────────────│                       │                        │                        │
```

### Example 2: Real-Time Notification Flow

```
Backend Event              NotificationController    Database                Frontend                 NavigationBar            NotificationBell
    │                            │                       │                        │                        │                        │
    │  Region access granted     │                       │                        │                        │                        │
    │───────────────────────────>│                       │                        │                        │                        │
    │                            │  Create notification  │                        │                        │                        │
    │                            │──────────────────────>│  INSERT INTO           │                        │                        │
    │                            │                       │  notifications         │                        │                        │
    │                            │                       │───────────────────────>│                        │                        │
    │                            │                       │  Return notification   │                        │                        │
    │                            │<──────────────────────│<───────────────────────│                        │                        │
    │                            │                       │                        │                        │                        │
    │                            │  WebSocket broadcast  │                        │                        │                        │
    │                            │────────────────────────────────────────────────>│                        │                        │
    │                            │                       │                        │  Add to Redux store    │                        │
    │                            │                       │                        │  Update unreadCount    │                        │
    │                            │                       │                        │───────────────────────>│                        │
    │                            │                       │                        │                        │  Update badge          │
    │                            │                       │                        │                        │───────────────────────>│
    │                            │                       │                        │                        │  Show: "1 new"         │
    │                            │                       │                        │                        │<───────────────────────│
    │                            │                       │                        │                        │                        │
    │  User clicks bell          │                       │                        │                        │                        │
    │<─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────│
    │                            │                       │                        │  Open notification     │                        │
    │                            │                       │                        │  dropdown              │                        │
    │                            │                       │                        │<───────────────────────│                        │
    │                            │                       │                        │  Show notifications    │                        │
    │                            │                       │                        │───────────────────────>│                        │
    │                            │                       │                        │                        │                        │
    │  User clicks notification  │                       │                        │                        │                        │
    │<─────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────────│
    │                            │                       │                        │  markAsRead(id)        │                        │
    │                            │<──────────────────────────────────────────────────────────────────────│                        │
    │                            │  PUT /notifications/  │                        │                        │                        │
    │                            │  :id/read             │                        │                        │                        │
    │                            │──────────────────────>│  UPDATE notifications  │                        │                        │
    │                            │                       │  SET is_read = true    │                        │                        │
    │                            │                       │───────────────────────>│                        │                        │
    │                            │  Success              │                        │                        │                        │
    │                            │<──────────────────────│<───────────────────────│                        │                        │
    │                            │                       │                        │  Navigate to page      │                        │
    │                            │                       │                        │───────────────────────>│                        │
```

---

## 🎯 Summary

This architecture document provides:

✅ **Complete System Overview** - Frontend, Backend, Database
✅ **Detailed File Connections** - Every import and dependency
✅ **Request-Response Flow** - Step-by-step data flow
✅ **Component Hierarchy** - Visual component trees
✅ **State Management** - Redux store architecture
✅ **API Integration** - Service layer patterns
✅ **Real-World Examples** - Login, Create User, Notifications
✅ **GIS Tools Workflow** - Complete Elevation Profile flow
✅ **Visual Diagrams** - ASCII art for clarity

---

**Document Version**: 1.0
**Last Updated**: 2025
**Created For**: OptiConnect GIS Platform
**Purpose**: Complete architectural understanding and onboarding
