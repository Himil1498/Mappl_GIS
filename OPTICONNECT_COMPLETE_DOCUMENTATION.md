# OptiConnect GIS Platform - Complete Documentation

## 📋 Table of Contents
1. [Application Overview](#application-overview)
2. [Technology Stack](#technology-stack)
3. [Architecture](#architecture)
4. [User Roles & Permissions](#user-roles--permissions)
5. [Core Features](#core-features)
6. [GIS Tools](#gis-tools)
7. [Frontend Structure](#frontend-structure)
8. [Backend Structure](#backend-structure)
9. [Database Schema](#database-schema)
10. [Data Flow](#data-flow)
11. [Security Features](#security-features)
12. [How It Works](#how-it-works)
13. [API Integration](#api-integration)
14. [Deployment](#deployment)

---

## 📱 Application Overview

**OptiConnect GIS Platform** is a comprehensive **Telecom GIS (Geographic Information System)** web application designed for infrastructure management, geospatial analysis, and real-time mapping for telecom operations.

### Key Purpose
- **Telecom Infrastructure Management**: Track towers, fiber optics, equipment
- **Geospatial Analysis**: Distance measurement, elevation profiles, area calculations
- **Region-Based Access Control**: Hierarchical region management with role-based permissions
- **Real-Time Collaboration**: Multi-user support with live notifications
- **Data Analytics**: Usage tracking, performance metrics, audit logging

---

## 🛠️ Technology Stack

### **Frontend Technologies**

| Package | Version | Purpose |
|---------|---------|---------|
| **React** | 19.1.1 | UI framework |
| **TypeScript** | 4.9.5 | Type safety |
| **Redux Toolkit** | 2.9.0 | State management |
| **Redux Persist** | 6.0.0 | Persist state across sessions |
| **React Router DOM** | 7.9.1 | Client-side routing |
| **Tailwind CSS** | 3.4.17 | Utility-first CSS framework |
| **Google Maps API** | 3.58.1 | Map integration |
| **@googlemaps/js-api-loader** | 1.16.10 | Google Maps loader |
| **Chart.js** | 4.5.0 | Data visualization |
| **react-chartjs-2** | 5.3.0 | React wrapper for Chart.js |
| **Recharts** | 3.2.1 | Alternative charting library |
| **Axios** | 1.12.2 | HTTP client |
| **jwt-decode** | 4.0.0 | JWT token parsing |
| **React Toastify** | 11.0.5 | Toast notifications |
| **Framer Motion** | 12.23.15 | Animations |
| **Headless UI** | 2.2.8 | Accessible UI components |
| **Heroicons** | 2.2.0 | Icon library |
| **jsPDF** | 3.0.3 | PDF generation |
| **jspdf-autotable** | 5.0.2 | PDF tables |
| **xlsx** | 0.18.5 | Excel file handling |
| **jszip** | 3.10.1 | ZIP compression |
| **react-datepicker** | 8.7.0 | Date picker component |
| **react-draggable** | 4.5.0 | Drag & drop functionality |
| **react-error-boundary** | 6.0.0 | Error handling |

### **Backend Technologies**

| Package | Version | Purpose |
|---------|---------|---------|
| **Node.js** | - | Runtime environment |
| **Express** | 4.18.2 | Web framework |
| **MySQL2** | 3.15.1 | Database driver |
| **bcryptjs** | 2.4.3 | Password hashing |
| **jsonwebtoken** | 9.0.2 | JWT authentication |
| **cors** | 2.8.5 | Cross-origin requests |
| **dotenv** | 16.3.1 | Environment variables |
| **express-validator** | 7.0.1 | Input validation |
| **express-rate-limit** | 7.1.5 | Rate limiting |
| **helmet** | 7.1.0 | Security headers |
| **morgan** | 1.10.0 | HTTP logging |
| **multer** | 1.4.5 | File uploads |
| **nodemailer** | 7.0.9 | Email service |
| **uuid** | 13.0.0 | Unique ID generation |
| **xlsx** | 0.18.5 | Excel operations |
| **xml2js** | 0.6.2 | XML parsing |
| **nodemon** | 3.0.2 | Development auto-reload |

---

## 🏗️ Architecture

### **System Architecture**

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT BROWSER                        │
│  ┌──────────────────────────────────────────────────┐   │
│  │         React Frontend (Port 3000)               │   │
│  │  ┌─────────────────────────────────────────┐     │   │
│  │  │  Components (Pages, Tools, UI)          │     │   │
│  │  │  Redux Store (State Management)         │     │   │
│  │  │  Services (API Calls)                   │     │   │
│  │  │  Google Maps Integration                │     │   │
│  │  └─────────────────────────────────────────┘     │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                         ↓ HTTPS
┌─────────────────────────────────────────────────────────┐
│             Express Backend (Port 5001)                  │
│  ┌──────────────────────────────────────────────────┐   │
│  │  REST API Endpoints                              │   │
│  │  ┌────────────────────────────────────────┐      │   │
│  │  │  Controllers (Business Logic)          │      │   │
│  │  │  Middleware (Auth, Validation, Logs)   │      │   │
│  │  │  Routes (API Endpoints)                │      │   │
│  │  └────────────────────────────────────────┘      │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
                         ↓ SQL
┌─────────────────────────────────────────────────────────┐
│              MySQL Database (Port 3306)                  │
│  ┌──────────────────────────────────────────────────┐   │
│  │  Tables:                                         │   │
│  │  - users                                         │   │
│  │  - regions                                       │   │
│  │  - groups                                        │   │
│  │  - permissions                                   │   │
│  │  - gis_tools_data                                │   │
│  │  - audit_logs                                    │   │
│  │  - notifications                                 │   │
│  │  - infrastructure                                │   │
│  │  └─ (40+ tables total)                           │   │
│  └──────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### **Application Flow**

```
User Login
    ↓
JWT Token Generated
    ↓
Token Stored in Redux + LocalStorage
    ↓
All API Requests Include JWT
    ↓
Backend Validates Token
    ↓
Check User Permissions & Region Access
    ↓
Execute Request & Return Data
    ↓
Frontend Updates UI
```

---

## 👥 User Roles & Permissions

### **Role Hierarchy**

1. **Admin** (Highest Authority)
   - Full system access
   - User management
   - Region assignment
   - Audit log access
   - System configuration

2. **Manager**
   - User management (limited)
   - Group management
   - Analytics access
   - Region management
   - Report generation

3. **Technician**
   - GIS tools access
   - Infrastructure management
   - Map interaction
   - Data entry

4. **User** (Basic Access)
   - Map viewing
   - Basic GIS tools
   - Personal profile management

### **Permission Matrix**

| Feature | Admin | Manager | Technician | User |
|---------|-------|---------|-----------|------|
| Dashboard | ✅ | ✅ | ✅ | ✅ |
| Map Access | ✅ | ✅ | ✅ | ✅ |
| GIS Tools | ✅ | ✅ | ✅ | ✅ |
| User Management | ✅ | ✅ | ❌ | ❌ |
| Group Management | ✅ | ✅ | ❌ | ❌ |
| Admin Panel | ✅ | ❌ | ❌ | ❌ |
| Analytics | ✅ | ✅ | ❌ | ❌ |
| Region Assignment | ✅ | ✅ | ❌ | ❌ |
| Audit Logs | ✅ | ❌ | ❌ | ❌ |
| System Settings | ✅ | ✅ | ❌ | ❌ |

---

## 🎯 Core Features

### **1. Dashboard**
- **KPI Cards**: Active users, total infrastructure, system health
- **Quick Actions**: Direct access to common tasks
- **Recent Activity**: User actions and system events
- **Analytics Charts**: Usage trends, performance metrics
- **System Health Monitor**: Real-time system status

### **2. Map Interface**
- **Google Maps Integration**: Satellite, terrain, roadmap views
- **Interactive Controls**: Zoom, pan, tilt, rotate
- **Coordinate Display**: Real-time lat/lng tracking
- **Search Functionality**: Location search with autocomplete
- **Custom Markers**: Infrastructure, regions, user-defined points
- **Layer Management**: Toggle visibility of different data layers
- **Bookmarks**: Save favorite locations

### **3. User Management**
- **User CRUD**: Create, read, update, delete users
- **Role Assignment**: Assign roles to users
- **Region Access**: Grant/revoke region permissions
- **Bulk Operations**: Import/export users via Excel
- **User Activity Tracking**: Monitor user actions
- **Password Reset**: Admin-initiated password resets
- **Email Verification**: User account verification

### **4. Group Management**
- **Group CRUD**: Manage user groups
- **Group Permissions**: Set group-level permissions
- **Member Management**: Add/remove group members
- **Hierarchical Structure**: Parent-child group relationships

### **5. Region Management**
- **Hierarchical Regions**: Country → State → District → City
- **Region Assignment**: Assign users to specific regions
- **Temporary Access**: Grant time-limited region access
- **Region Requests**: Users can request region access
- **Bulk Assignment**: Assign multiple users to regions

### **6. Admin Panel**
- **Audit Logs**: Complete system activity tracking
- **User Management**: Advanced user operations
- **Region Reports**: Export region-based reports
- **Notification Management**: System-wide notifications
- **Password Reset Requests**: Approve/deny reset requests
- **Temporary Access Management**: Monitor time-limited access

### **7. Analytics**
- **Usage Statistics**: Tool usage, user activity
- **Performance Metrics**: System performance tracking
- **Region Analytics**: Region-wise usage data
- **User Behavior**: Track user patterns
- **Export Reports**: PDF, Excel export

### **8. GIS Data Hub**
- **Data Management**: Upload, download, delete GIS data
- **File Support**: KML, GeoJSON, Shapefile, Excel
- **Data Visualization**: Preview data on map
- **Data Export**: Multiple format support
- **Version Control**: Track data changes

### **9. Notifications**
- **Real-Time Alerts**: Push notifications
- **Notification Center**: Centralized notification view
- **Notification Types**: Info, warning, error, success
- **Mark as Read**: Track notification status
- **Email Integration**: Email notifications

### **10. User Profile**
- **Profile Management**: Update personal information
- **Password Change**: Secure password updates
- **Access History**: View login history
- **Preferences**: Customize user experience

---

## 🗺️ GIS Tools

### **1. Distance Measurement Tool**
**Purpose**: Measure distance between multiple points

**Features**:
- Click multiple points on map
- Real-time distance calculation
- Support for metric and imperial units
- Path visualization with polyline
- Cumulative distance display
- Save measurements to database

**How It Works**:
```
1. User activates tool
2. Click map to place waypoints
3. Calculate distances using Haversine formula
4. Display total distance
5. Save to backend for future reference
```

**API Endpoint**: `POST /api/distance-measurements`

---

### **2. Elevation Profile Tool**
**Purpose**: Analyze terrain elevation between two points

**Features**:
- Two-point elevation profiling
- Interactive graph with hover preview
- Three view modes (Mini, Max, Full)
- Live map synchronization
- High/low point markers
- Elevation gain/loss calculation
- Save profiles to database

**How It Works**:
```
1. Place Point A and Point B
2. Fetch elevation data from Google API (100 samples)
3. Process and calculate statistics
4. Render interactive Chart.js graph
5. Hover graph → See location on map
6. Click graph → Pin location
7. Save profile
```

**Technical Details**:
- **Mini Mode**: 320px height, full width at bottom
- **Max Mode**: 90vh height, expanded stats
- **Full Mode**: Fullscreen immersive view
- **Data Points**: 100 elevation samples per profile
- **API**: Google Maps Elevation Service

**API Endpoint**: `POST /api/elevation-profiles`

---

### **3. Polygon Drawing Tool**
**Purpose**: Draw and calculate polygon areas

**Features**:
- Click to draw polygon vertices
- Close polygon by clicking first point
- Area calculation (sq meters, sq km, acres)
- Fill color and opacity control
- Save polygons to database
- Edit existing polygons

**How It Works**:
```
1. Activate polygon tool
2. Click map to place vertices
3. Close polygon
4. Calculate area using Google Geometry API
5. Display area in multiple units
6. Save polygon with metadata
```

**API Endpoint**: `POST /api/polygon-drawings`

---

### **4. Circle Drawing Tool**
**Purpose**: Draw circles and calculate areas

**Features**:
- Click center point
- Drag to set radius
- Real-time radius display
- Area calculation
- Adjustable after creation
- Save to database

**How It Works**:
```
1. Click map for center
2. Drag mouse to set radius
3. Calculate area = π × r²
4. Display circle on map
5. Save circle data
```

**API Endpoint**: `POST /api/circle-drawings`

---

### **5. Sector RF Tool**
**Purpose**: Radio frequency coverage planning

**Features**:
- Create RF sectors with azimuth and beamwidth
- Visual coverage representation
- Sector properties configuration
- Tower location management
- Coverage area calculation
- Save sector configurations

**How It Works**:
```
1. Place tower marker
2. Configure sector:
   - Azimuth (direction)
   - Beamwidth (coverage angle)
   - Radius (range)
3. Render sector on map
4. Calculate coverage area
5. Save sector to database
```

**API Endpoint**: `POST /api/sector-rf`

---

### **6. Infrastructure Management Tool**
**Purpose**: Manage telecom infrastructure assets

**Features**:
- Add/edit/delete infrastructure
- Infrastructure types:
  - Cell towers
  - Fiber optic cables
  - Equipment locations
  - Service areas
- Asset properties tracking
- Status monitoring
- Maintenance scheduling
- Export infrastructure reports

**How It Works**:
```
1. Select infrastructure type
2. Place marker on map
3. Fill in asset details:
   - Name
   - Type
   - Status
   - Specifications
4. Save to database
5. View/edit from Data Hub
```

**API Endpoint**: `POST /api/infrastructure`

---

## 📁 Frontend Structure

```
Frontend/src/
├── components/
│   ├── admin/               # Admin-only components
│   │   ├── AuditLogViewer.tsx
│   │   ├── AuditLogsManagement.tsx
│   │   ├── BulkRegionAssignment.tsx
│   │   ├── RegionRequestManagement.tsx
│   │   ├── RegionReportsExport.tsx
│   │   └── TemporaryAccessManagement.tsx
│   ├── common/              # Reusable UI components
│   │   ├── NavigationBar.tsx
│   │   ├── Footer.tsx
│   │   ├── LoadingStates.tsx
│   │   ├── ErrorBoundary.tsx
│   │   ├── NotificationDialog.tsx
│   │   ├── ConfirmDialog.tsx
│   │   ├── DeleteConfirmationDialog.tsx
│   │   └── RequirePermission.tsx
│   ├── dashboard/           # Dashboard components
│   │   ├── DashboardLayout.tsx
│   │   ├── KPICards.tsx
│   │   ├── InfrastructureKPICards.tsx
│   │   ├── UserStatsPanel.tsx
│   │   ├── SystemHealthMonitor.tsx
│   │   └── UserDetailModal.tsx
│   ├── groups/              # Group management
│   │   ├── GroupsList.tsx
│   │   ├── GroupDetailsDialog.tsx
│   │   └── GroupForm.tsx
│   ├── map/                 # Map-related components
│   │   ├── MapControlsPanel.tsx
│   │   ├── MapToolbar.tsx
│   │   ├── CustomMapControls.tsx
│   │   ├── MapSearchBox.tsx
│   │   ├── MapSearchButton.tsx
│   │   ├── MapSettings.tsx
│   │   ├── CoordinatesDisplay.tsx
│   │   └── ViewOnMapDetails.tsx
│   ├── tools/               # GIS Tools
│   │   ├── DistanceMeasurementTool.tsx
│   │   ├── ElevationProfileTool.tsx
│   │   ├── PolygonDrawingTool.tsx
│   │   ├── CircleDrawingTool.tsx
│   │   ├── SectorRFTool.tsx
│   │   ├── InfrastructureManagementTool.tsx
│   │   └── DataHub.tsx
│   ├── users/               # User management
│   │   ├── UserManagement.tsx
│   │   ├── UserPermissionsDialog.tsx
│   │   └── ChangePasswordDialog.tsx
│   ├── user/                # User-facing features
│   │   ├── RegionRequestForm.tsx
│   │   └── RegionAccessRequestForm.tsx
│   └── search/              # Global search
│       └── GlobalSearch.tsx
├── contexts/                # React Context providers
│   ├── AuthContext.tsx      # Authentication state
│   ├── ThemeContext.tsx     # Dark/light theme
│   └── GoogleMapsContext.tsx # Google Maps API
├── hooks/                   # Custom React hooks
│   └── useTemporaryRegionMonitor.ts
├── pages/                   # Page components
│   ├── Dashboard.tsx
│   ├── MapPage.tsx
│   ├── UsersPage.tsx
│   ├── GroupsManagement.tsx
│   ├── AdminPage.tsx
│   ├── AnalyticsPage.tsx
│   ├── GISDataHub.tsx
│   ├── LoginPage.tsx
│   ├── UserProfile.tsx
│   ├── Settings.tsx
│   ├── NotificationsPage.tsx
│   ├── EmailVerificationPage.tsx
│   ├── ResendVerificationPage.tsx
│   └── admin/
│       └── PasswordResetRequests.tsx
├── services/                # API service layer
│   ├── apiService.ts         # Base API client
│   ├── userService.ts
│   ├── groupService.ts
│   ├── regionRequestService.ts
│   ├── temporaryAccessService.ts
│   ├── gisToolsService.ts
│   ├── analyticsService.ts
│   ├── auditService.ts
│   ├── notificationService.ts
│   ├── bookmarkService.ts
│   ├── searchService.ts
│   ├── dataHubService.ts
│   └── websocketService.ts
├── store/                   # Redux store
│   ├── index.ts             # Store configuration
│   ├── authSlice.ts         # Auth state
│   ├── mapSlice.ts          # Map state
│   └── notificationSlice.ts # Notification state
├── types/                   # TypeScript types
│   ├── auth.types.ts
│   ├── user.types.ts
│   ├── gisTools.types.ts
│   └── api.types.ts
├── utils/                   # Utility functions
│   ├── environment.ts       # Environment config
│   ├── indiaBoundaryCheck.ts
│   ├── regionMapping.ts
│   ├── toast.ts
│   └── formatters.ts
├── App.tsx                  # Root component
├── index.tsx                # Entry point
└── App.css                  # Global styles
```

---

## 🗄️ Backend Structure

```
Backend/
├── src/
│   ├── controllers/         # Business logic
│   │   ├── analyticsController.js
│   │   ├── auditController.js
│   │   ├── bookmarkController.js
│   │   ├── circleDrawingController.js
│   │   ├── dataHubController.js
│   │   ├── distanceMeasurementController.js
│   │   ├── elevationProfileController.js
│   │   ├── featureController.js
│   │   ├── groupController.js
│   │   ├── infrastructureAuditController.js
│   │   ├── layerManagementController.js
│   │   ├── notificationController.js
│   │   ├── passwordResetRequestController.js
│   │   ├── permissionController.js
│   │   ├── polygonDrawingController.js
│   │   ├── preferencesController.js
│   │   ├── regionController.js
│   │   ├── regionRequestController.js
│   │   ├── reportsController.js
│   │   ├── searchController.js
│   │   ├── searchHistoryController.js
│   │   ├── sectorRFController.js
│   │   ├── temporaryAccessController.js
│   │   └── userMapPreferencesController.js
│   ├── routes/              # API endpoints
│   │   ├── analytics.routes.js
│   │   ├── audit.routes.js
│   │   ├── bookmark.routes.js
│   │   ├── circleDrawing.routes.js
│   │   ├── dataHub.routes.js
│   │   ├── distanceMeasurement.routes.js
│   │   ├── elevationProfile.routes.js
│   │   ├── feature.routes.js
│   │   ├── group.routes.js
│   │   ├── layerManagement.routes.js
│   │   ├── notification.routes.js
│   │   ├── passwordResetRequest.routes.js
│   │   ├── permission.routes.js
│   │   ├── polygonDrawing.routes.js
│   │   ├── preferences.routes.js
│   │   ├── region.routes.js
│   │   ├── regionRequest.routes.js
│   │   ├── reports.routes.js
│   │   ├── search.routes.js
│   │   ├── searchHistory.routes.js
│   │   ├── sectorRF.routes.js
│   │   ├── temporaryAccess.routes.js
│   │   └── userMapPreferences.routes.js
│   ├── middleware/          # Express middleware
│   │   ├── auth.js          # JWT authentication
│   │   ├── errorHandler.js  # Error handling
│   │   └── performanceTracking.js
│   ├── config/              # Configuration files
│   │   ├── database.js      # MySQL connection
│   │   └── initTables.js    # Database schema
│   └── utils/               # Utility functions
│       ├── jwt.js           # JWT helpers
│       ├── bcrypt.js        # Password hashing
│       └── temporaryAccessCleanup.js
├── scripts/                 # Utility scripts
│   ├── addSampleGISData.js
│   ├── run-migration.js
│   └── add-email-verification.js
├── server.js                # Express server entry point
├── .env                     # Environment variables
└── package.json             # Dependencies
```

---

## 🗃️ Database Schema

### **Core Tables**

#### **users**
```sql
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL,
  role ENUM('Admin', 'Manager', 'Technician', 'User'),
  is_active BOOLEAN DEFAULT true,
  email_verified BOOLEAN DEFAULT false,
  verification_token VARCHAR(255),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### **regions**
```sql
CREATE TABLE regions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  type ENUM('Country', 'State', 'District', 'City'),
  parent_region_id INT,
  geometry POLYGON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (parent_region_id) REFERENCES regions(id)
);
```

#### **user_regions**
```sql
CREATE TABLE user_regions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  region_id INT NOT NULL,
  access_type ENUM('Permanent', 'Temporary'),
  expires_at TIMESTAMP NULL,
  granted_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE,
  FOREIGN KEY (granted_by) REFERENCES users(id)
);
```

#### **groups**
```sql
CREATE TABLE groups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);
```

#### **audit_logs**
```sql
CREATE TABLE audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  action VARCHAR(255) NOT NULL,
  resource_type VARCHAR(100),
  resource_id INT,
  details TEXT,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);
```

#### **notifications**
```sql
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('info', 'warning', 'error', 'success') DEFAULT 'info',
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### **GIS Tool Tables**

#### **distance_measurements**
```sql
CREATE TABLE distance_measurements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  measurement_name VARCHAR(255),
  waypoints JSON NOT NULL,
  total_distance DECIMAL(15, 2),
  unit VARCHAR(20) DEFAULT 'km',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### **elevation_profiles**
```sql
CREATE TABLE elevation_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  profile_name VARCHAR(255) NOT NULL,
  start_point JSON NOT NULL,
  end_point JSON NOT NULL,
  elevation_data JSON NOT NULL,
  total_distance DECIMAL(15, 2),
  max_elevation DECIMAL(10, 2),
  min_elevation DECIMAL(10, 2),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### **polygon_drawings**
```sql
CREATE TABLE polygon_drawings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  polygon_name VARCHAR(255),
  vertices JSON NOT NULL,
  area DECIMAL(15, 2),
  perimeter DECIMAL(15, 2),
  fill_color VARCHAR(20),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### **circle_drawings**
```sql
CREATE TABLE circle_drawings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  circle_name VARCHAR(255),
  center_point JSON NOT NULL,
  radius DECIMAL(15, 2),
  area DECIMAL(15, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### **sector_rf**
```sql
CREATE TABLE sector_rf (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  sector_name VARCHAR(255),
  center_point JSON NOT NULL,
  azimuth DECIMAL(5, 2),
  beamwidth DECIMAL(5, 2),
  radius DECIMAL(10, 2),
  frequency VARCHAR(50),
  power DECIMAL(10, 2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

#### **infrastructure**
```sql
CREATE TABLE infrastructure (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  type ENUM('Tower', 'Fiber', 'Equipment', 'Other'),
  location JSON NOT NULL,
  status ENUM('Active', 'Inactive', 'Maintenance'),
  properties JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

---

## 🔄 Data Flow

### **Authentication Flow**

```
1. User enters credentials
   ↓
2. POST /api/auth/login
   ↓
3. Backend validates credentials
   ↓
4. Generate JWT token (expires in 24h)
   ↓
5. Return token + user data
   ↓
6. Frontend stores in Redux + LocalStorage
   ↓
7. All subsequent API calls include:
   Authorization: Bearer <token>
   ↓
8. Backend validates token on each request
   ↓
9. Check user permissions & region access
   ↓
10. Execute request or return 401/403
```

### **GIS Tool Data Flow**

```
User Action (Draw/Measure)
    ↓
Frontend Calculation
    ↓
Display on Map (Immediate Feedback)
    ↓
User Clicks "Save"
    ↓
POST /api/[tool-endpoint]
    ↓
Backend Validation
    ↓
Insert into MySQL
    ↓
Return Success Response
    ↓
Update Frontend State
    ↓
Show Toast Notification
```

### **Region Access Check Flow**

```
User Attempts Action on Map
    ↓
Get clicked location (lat, lng)
    ↓
Check: isPointInsideIndia(lat, lng)
    ↓ YES
Check: isPointInAssignedRegion(lat, lng, user)
    ↓ YES
Allow Action
    ↓ NO
Show "Access Denied" message
```

---

## 🔐 Security Features

### **1. Authentication**
- **JWT Tokens**: Secure token-based authentication
- **Token Expiry**: 24-hour token lifetime
- **Password Hashing**: bcrypt with salt rounds
- **Email Verification**: Verify user emails before access

### **2. Authorization**
- **Role-Based Access Control (RBAC)**: Four-tier role system
- **Route Protection**: Protected routes for authenticated users
- **Permission Checks**: Granular permission validation
- **Region-Based Access**: Geographic access restrictions

### **3. Backend Security**
- **Helmet**: Security HTTP headers
- **CORS**: Configured cross-origin requests
- **Rate Limiting**: Prevent brute force attacks
- **Input Validation**: Express-validator for all inputs
- **SQL Injection Prevention**: Prepared statements with MySQL2
- **XSS Protection**: Input sanitization

### **4. Data Security**
- **Encrypted Passwords**: Never store plain text passwords
- **Secure Cookie**: HttpOnly, Secure flags
- **Environment Variables**: Sensitive data in .env
- **Audit Logging**: Track all user actions

### **5. Frontend Security**
- **Error Boundaries**: Catch and handle React errors
- **Input Sanitization**: Prevent XSS attacks
- **HTTPS Only**: Force secure connections
- **Token Refresh**: Auto-refresh expired tokens

---

## ⚙️ How It Works

### **Application Startup**

1. **Backend Initialization**
```javascript
// server.js
Express App Created
    ↓
Load Environment Variables (.env)
    ↓
Connect to MySQL Database
    ↓
Initialize Tables (if not exist)
    ↓
Configure Middleware:
    - CORS
    - Helmet
    - Morgan (logging)
    - Body Parser
    - Rate Limiting
    ↓
Register API Routes
    ↓
Start Server on Port 5001
    ↓
Ready to Accept Requests
```

2. **Frontend Initialization**
```javascript
// index.tsx → App.tsx
React App Mounted
    ↓
Load Redux Store
    ↓
Load Persisted State (LocalStorage)
    ↓
Initialize Context Providers:
    - ThemeProvider (Dark/Light mode)
    - AuthProvider (User state)
    - GoogleMapsProvider (Maps API)
    ↓
Check Authentication Status
    ↓
Redirect to Dashboard or Login
    ↓
Render Navigation + Routes
```

### **User Login Process**

```
Step 1: User enters email & password
    ↓
Step 2: Frontend validates inputs
    ↓
Step 3: POST /api/auth/login
    ↓
Step 4: Backend:
    - Find user by email
    - Compare password hash
    - Check email verification
    - Check account status
    ↓
Step 5: Generate JWT token
    ↓
Step 6: Return:
    {
      token: "jwt_token_here",
      user: {
        id, name, email, role, regions
      }
    }
    ↓
Step 7: Frontend stores:
    - Token in LocalStorage
    - User data in Redux
    ↓
Step 8: Redirect to Dashboard
    ↓
Step 9: Load user-specific data
```

### **Map Interaction Workflow**

```
User Opens Map Page
    ↓
Load Google Maps API
    ↓
Initialize Map with default view (India)
    ↓
Load User's Region Boundaries
    ↓
Display Region Overlays
    ↓
User Clicks GIS Tool
    ↓
Tool Component Loads
    ↓
Add Map Click Listener
    ↓
User Clicks Map Location
    ↓
Check Region Access
    ↓ Allowed
Tool Performs Action:
    - Place Marker
    - Calculate Distance
    - Fetch Elevation
    - Draw Shape
    ↓
Display Result on Map
    ↓
User Saves Data
    ↓
POST to Backend API
    ↓
Store in Database
    ↓
Show Success Toast
```

### **Notification System**

```
Backend Event Occurs:
    - User action
    - System alert
    - Region request
    ↓
Create Notification Record:
    INSERT INTO notifications
    ↓
WebSocket Broadcast (if real-time enabled)
    ↓
Frontend Receives Notification
    ↓
Update Notification Count (Bell Icon)
    ↓
User Clicks Notification Bell
    ↓
Fetch Notifications:
    GET /api/notifications
    ↓
Display in Notification Panel
    ↓
User Clicks Notification
    ↓
Mark as Read:
    PUT /api/notifications/:id/read
    ↓
Navigate to Related Page
```

### **Elevation Profile Tool Workflow (Detailed)**

```
Step 1: User Opens Elevation Profile Tool
    ↓
Step 2: Tool renders as bottom mini bar (h-80 / 320px)
    ↓
Step 3: Instruction: "Click map to place start point"
    ↓
Step 4: User clicks map → Point A placed (Green marker)
    ↓
Step 5: Check region access for Point A
    ↓ Allowed
Step 6: Instruction: "Click map to place end point"
    ↓
Step 7: User clicks map → Point B placed (Red marker)
    ↓
Step 8: Check region access for Point B
    ↓ Allowed
Step 9: Draw blue polyline between A and B
    ↓
Step 10: Calculate distance:
    google.maps.geometry.spherical.computeDistanceBetween()
    ↓
Step 11: Fetch elevation data:
    Request: {
      path: [Point A, Point B],
      samples: 100
    }
    ↓
    Google Elevation API
    ↓
    Response: 100 elevation points
    ↓
Step 12: Process data:
    - Calculate elevation for each point
    - Find highest point
    - Find lowest point
    - Calculate elevation gain
    - Calculate elevation loss
    ↓
Step 13: Place High/Low markers on map:
    - Green marker with "H" (bounces)
    - Blue marker with "L" (bounces)
    ↓
Step 14: Render Chart.js graph in bottom bar
    ↓
Step 15: User hovers over graph
    ↓
Step 16: Show orange marker at hovered location
    ↓
Step 17: Display info window with elevation
    ↓
Step 18: User clicks graph point
    ↓
Step 19: Place purple pinned marker
    ↓
Step 20: User clicks "Max" button
    ↓
Step 21: Expand to 90vh with full statistics
    ↓
Step 22: User clicks "Full" button
    ↓
Step 23: Open fullscreen modal overlay
    ↓
Step 24: User clicks "Save"
    ↓
Step 25: Show save dialog
    ↓
Step 26: User enters name and description
    ↓
Step 27: POST /api/elevation-profiles
    {
      profile_name: "...",
      start_point: {...},
      end_point: {...},
      elevation_data: [...],
      total_distance: 720.01,
      max_elevation: 680.5,
      min_elevation: 253.5,
      notes: "..."
    }
    ↓
Step 28: Backend saves to database
    ↓
Step 29: Track analytics:
    INSERT INTO analytics
    ↓
Step 30: Return success response
    ↓
Step 31: Show "Profile saved!" toast
    ↓
Step 32: Clear all markers and graph
    ↓
Step 33: Ready for new profile
```

---

## 🔌 API Integration

### **Base URL**: `http://localhost:5001/api`

### **Authentication Endpoints**

```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/logout
POST   /api/auth/refresh-token
POST   /api/auth/verify-email
POST   /api/auth/resend-verification
```

### **User Management Endpoints**

```
GET    /api/users
GET    /api/users/:id
POST   /api/users
PUT    /api/users/:id
DELETE /api/users/:id
PUT    /api/users/:id/role
PUT    /api/users/:id/status
```

### **Region Management Endpoints**

```
GET    /api/regions
GET    /api/regions/:id
POST   /api/regions
PUT    /api/regions/:id
DELETE /api/regions/:id
POST   /api/user-regions
DELETE /api/user-regions/:id
GET    /api/user-regions/user/:userId
```

### **GIS Tools Endpoints**

```
POST   /api/distance-measurements
GET    /api/distance-measurements/user/:userId
DELETE /api/distance-measurements/:id

POST   /api/elevation-profiles
GET    /api/elevation-profiles/user/:userId
DELETE /api/elevation-profiles/:id

POST   /api/polygon-drawings
GET    /api/polygon-drawings/user/:userId
DELETE /api/polygon-drawings/:id

POST   /api/circle-drawings
GET    /api/circle-drawings/user/:userId
DELETE /api/circle-drawings/:id

POST   /api/sector-rf
GET    /api/sector-rf/user/:userId
DELETE /api/sector-rf/:id

POST   /api/infrastructure
GET    /api/infrastructure
PUT    /api/infrastructure/:id
DELETE /api/infrastructure/:id
```

### **Analytics Endpoints**

```
GET    /api/analytics/usage-stats
GET    /api/analytics/user-activity
GET    /api/analytics/tool-usage
GET    /api/analytics/region-stats
POST   /api/analytics/track-tool-usage
```

### **Notification Endpoints**

```
GET    /api/notifications
GET    /api/notifications/unread-count
POST   /api/notifications
PUT    /api/notifications/:id/read
PUT    /api/notifications/mark-all-read
DELETE /api/notifications/:id
```

### **Group Management Endpoints**

```
GET    /api/groups
GET    /api/groups/:id
POST   /api/groups
PUT    /api/groups/:id
DELETE /api/groups/:id
POST   /api/groups/:id/members
DELETE /api/groups/:id/members/:userId
```

### **Audit Log Endpoints**

```
GET    /api/audit-logs
GET    /api/audit-logs/user/:userId
GET    /api/audit-logs/resource/:type/:id
POST   /api/audit-logs
```

### **Data Hub Endpoints**

```
GET    /api/data-hub/files
POST   /api/data-hub/upload
GET    /api/data-hub/download/:id
DELETE /api/data-hub/files/:id
```

### **Search Endpoints**

```
POST   /api/search
GET    /api/search/history
POST   /api/search/history
DELETE /api/search/history/:id
```

### **Request Headers**

All authenticated API requests must include:

```javascript
{
  "Authorization": "Bearer <jwt_token>",
  "Content-Type": "application/json"
}
```

### **Response Format**

**Success Response**:
```json
{
  "success": true,
  "data": { ... },
  "message": "Operation successful"
}
```

**Error Response**:
```json
{
  "success": false,
  "error": "Error message",
  "details": "Additional error details"
}
```

---

## 🚀 Deployment

### **Environment Variables**

**Frontend (.env)**:
```bash
REACT_APP_API_URL=http://localhost:5001
REACT_APP_GOOGLE_MAPS_API_KEY=your_google_maps_key
REACT_APP_ENVIRONMENT=production
REACT_APP_VERSION=1.0.0
```

**Backend (.env)**:
```bash
# Server
PORT=5001
NODE_ENV=production

# Database
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=opticonnect_gis
DB_PORT=3306

# JWT
JWT_SECRET=your_super_secret_key_here
JWT_EXPIRES_IN=24h

# Email (Nodemailer)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_app_password
EMAIL_FROM=noreply@opticonnect.com

# Google Maps
GOOGLE_MAPS_API_KEY=your_google_maps_key

# CORS
CORS_ORIGIN=http://localhost:3000
```

### **Production Deployment Steps**

1. **Build Frontend**:
```bash
cd Frontend
npm run build
# Creates optimized production build in /build
```

2. **Setup Backend**:
```bash
cd Backend
npm install --production
# Initialize database tables
node src/config/initTables.js
```

3. **Configure Nginx** (Reverse Proxy):
```nginx
server {
    listen 80;
    server_name yourdomain.com;

    # Frontend
    location / {
        root /var/www/opticonnect/frontend/build;
        try_files $uri /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

4. **Start Backend with PM2**:
```bash
npm install -g pm2
pm2 start server.js --name opticonnect-backend
pm2 save
pm2 startup
```

5. **SSL Certificate** (Let's Encrypt):
```bash
sudo certbot --nginx -d yourdomain.com
```

---

## 📈 Performance Optimizations

1. **Code Splitting**: React.lazy() for route-based splitting
2. **Memoization**: React.memo for expensive components
3. **Virtual Scrolling**: Large lists with react-window
4. **Image Optimization**: Lazy loading images
5. **API Caching**: Cache frequent API responses
6. **Database Indexing**: Index frequently queried columns
7. **Connection Pooling**: MySQL connection pool
8. **Compression**: Gzip compression for API responses

---

## 🐛 Debugging & Monitoring

### **Frontend Debugging**
- **React DevTools**: Component inspection
- **Redux DevTools**: State debugging
- **Console Logs**: Development mode logging
- **Error Boundaries**: Catch runtime errors

### **Backend Monitoring**
- **Morgan**: HTTP request logging
- **Audit Logs**: Track all user actions
- **Performance Tracking**: API response times
- **Error Logs**: Log all errors to file

### **Database Monitoring**
- **Query Logs**: Enable MySQL query logging
- **Slow Query Log**: Identify slow queries
- **Connection Stats**: Monitor active connections

---

## 📚 Development Workflow

1. **Setup Development Environment**:
```bash
# Clone repository
git clone <repo-url>

# Install frontend dependencies
cd Frontend
npm install

# Install backend dependencies
cd ../Backend
npm install

# Setup environment variables
cp .env.example .env
# Edit .env with your configuration
```

2. **Start Development Servers**:
```bash
# Terminal 1: Backend
cd Backend
npm run dev

# Terminal 2: Frontend
cd Frontend
npm start
```

3. **Make Changes**:
- Edit files in Frontend/src or Backend/src
- Changes auto-reload in development

4. **Test Changes**:
```bash
# Frontend tests
cd Frontend
npm test

# Backend tests
cd Backend
npm test
```

5. **Commit & Deploy**:
```bash
git add .
git commit -m "Feature: Description"
git push origin main
```

---

## 🎓 Best Practices

### **Code Style**
- Use TypeScript for type safety
- Follow ESLint rules
- Use Prettier for formatting
- Write meaningful comments

### **Component Structure**
- One component per file
- Use functional components with hooks
- Extract reusable logic into custom hooks
- Keep components small and focused

### **State Management**
- Use Redux for global state
- Use React Context for theme/auth
- Use local state for component-specific data
- Avoid prop drilling

### **API Calls**
- Centralize API calls in services
- Handle errors gracefully
- Show loading states
- Cache when appropriate

### **Security**
- Never commit sensitive data
- Validate all user inputs
- Sanitize data before rendering
- Use prepared statements for SQL

---

## 📞 Support & Maintenance

### **Common Issues**

1. **"Cannot connect to database"**
   - Check MySQL is running
   - Verify .env database credentials
   - Ensure database exists

2. **"Google Maps not loading"**
   - Check API key is valid
   - Verify API key has Maps JavaScript API enabled
   - Check CORS settings

3. **"401 Unauthorized"**
   - Token expired (re-login)
   - Token invalid (clear storage and re-login)
   - User doesn't have required permissions

4. **"Region access denied"**
   - User not assigned to region
   - Temporary access expired
   - Admin needs to grant access

---

## 🎯 Summary

**OptiConnect GIS Platform** is a production-ready, enterprise-grade telecom GIS application with:

✅ **Full-Stack Architecture**: React + Node.js + MySQL
✅ **6 Advanced GIS Tools**: Distance, Elevation, Polygon, Circle, Sector, Infrastructure
✅ **Role-Based Access Control**: 4-tier permission system
✅ **Region Management**: Hierarchical geographic access control
✅ **Real-Time Features**: WebSocket notifications, live updates
✅ **Analytics & Reporting**: Usage tracking, audit logs, export capabilities
✅ **Security First**: JWT auth, input validation, audit logging
✅ **Scalable Design**: Modular architecture, optimized performance
✅ **Production Ready**: Error handling, monitoring, deployment configurations

---

**Version**: 1.0.0
**Last Updated**: 2025
**License**: ISC
**Platform**: Web (Desktop, Tablet, Mobile)
