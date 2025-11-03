# OptiConnect GIS - Complete Database Setup Documentation

## 📋 Table of Contents
1. [Database Overview](#database-overview)
2. [Database Creation](#database-creation)
3. [All Table Creation Queries](#all-table-creation-queries)
4. [Relationships & Foreign Keys](#relationships--foreign-keys)
5. [Indexes for Performance](#indexes-for-performance)
6. [Sample Data / Seed Queries](#sample-data--seed-queries)
7. [Database Diagram](#database-diagram)
8. [Common Queries](#common-queries)
9. [Backup & Restore](#backup--restore)
10. [Maintenance & Optimization](#maintenance--optimization)
11. [Troubleshooting](#troubleshooting)

---

## 📊 Database Overview

### Database Information
- **Name**: `opticonnect_gis`
- **Engine**: MySQL 8.0+
- **Charset**: utf8mb4
- **Collation**: utf8mb4_unicode_ci
- **Total Tables**: 45+
- **Storage Engine**: InnoDB (for transaction support)

### Database Purpose
This database stores all data for the OptiConnect GIS Platform including:
- User accounts and authentication
- Geographic regions and hierarchies
- GIS tool measurements and drawings
- Infrastructure assets
- Audit logs and analytics
- Notifications and user preferences

---

## 🗄️ Database Creation

### Step 1: Create Database

```sql
-- Drop existing database if exists (WARNING: This will delete all data)
DROP DATABASE IF EXISTS opticonnect_gis;

-- Create database with UTF8MB4 support
CREATE DATABASE opticonnect_gis
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

-- Use the database
USE opticonnect_gis;
```

---

## 📝 All Table Creation Queries

### 1. Users Table

```sql
-- Users table - Core authentication and user management
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password VARCHAR(255) NOT NULL COMMENT 'bcrypt hashed password',
  role ENUM('Admin', 'Manager', 'Technician', 'User') DEFAULT 'User',
  is_active BOOLEAN DEFAULT true COMMENT 'Account activation status',
  email_verified BOOLEAN DEFAULT false COMMENT 'Email verification status',
  verification_token VARCHAR(255) DEFAULT NULL COMMENT 'Email verification token',
  verification_token_expires DATETIME DEFAULT NULL,
  reset_password_token VARCHAR(255) DEFAULT NULL,
  reset_password_expires DATETIME DEFAULT NULL,
  last_login DATETIME DEFAULT NULL,
  login_attempts INT DEFAULT 0,
  locked_until DATETIME DEFAULT NULL,
  profile_picture VARCHAR(500) DEFAULT NULL,
  phone VARCHAR(20) DEFAULT NULL,
  department VARCHAR(100) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_email (email),
  INDEX idx_role (role),
  INDEX idx_is_active (is_active)
) ENGINE=InnoDB COMMENT='User accounts and authentication';
```

---

### 2. Regions Table

```sql
-- Regions table - Hierarchical geographic regions
CREATE TABLE regions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL COMMENT 'Unique region code',
  type ENUM('Country', 'State', 'District', 'City', 'Zone') NOT NULL,
  parent_region_id INT DEFAULT NULL COMMENT 'For hierarchical structure',
  boundary_data JSON DEFAULT NULL COMMENT 'GeoJSON boundary coordinates',
  center_lat DECIMAL(10, 8) DEFAULT NULL,
  center_lng DECIMAL(11, 8) DEFAULT NULL,
  zoom_level INT DEFAULT 10,
  population INT DEFAULT NULL,
  area_sqkm DECIMAL(15, 2) DEFAULT NULL,
  is_active BOOLEAN DEFAULT true,
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (parent_region_id) REFERENCES regions(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,

  INDEX idx_type (type),
  INDEX idx_parent (parent_region_id),
  INDEX idx_code (code)
) ENGINE=InnoDB COMMENT='Geographic regions with hierarchy';
```

---

### 3. User Regions Table

```sql
-- User regions table - Links users to regions
CREATE TABLE user_regions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  region_id INT NOT NULL,
  access_type ENUM('Permanent', 'Temporary') DEFAULT 'Permanent',
  granted_by INT NOT NULL COMMENT 'Admin/Manager who granted access',
  granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NULL DEFAULT NULL COMMENT 'For temporary access',
  reason TEXT DEFAULT NULL COMMENT 'Reason for region access',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE,
  FOREIGN KEY (granted_by) REFERENCES users(id) ON DELETE RESTRICT,

  UNIQUE KEY unique_user_region (user_id, region_id),
  INDEX idx_user (user_id),
  INDEX idx_region (region_id),
  INDEX idx_expires (expires_at),
  INDEX idx_access_type (access_type)
) ENGINE=InnoDB COMMENT='User region access permissions';
```

---

### 4. Region Requests Table

```sql
-- Region requests table - Users request access to regions
CREATE TABLE region_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  region_id INT NOT NULL,
  reason TEXT NOT NULL COMMENT 'Why user needs access',
  access_duration VARCHAR(50) DEFAULT NULL COMMENT 'e.g., 30 days, permanent',
  status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
  reviewed_by INT DEFAULT NULL,
  reviewed_at TIMESTAMP NULL DEFAULT NULL,
  review_comments TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='Region access requests from users';
```

---

### 5. Groups Table

```sql
-- Groups table - User groups for bulk permissions
CREATE TABLE groups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT DEFAULT NULL,
  group_type ENUM('Department', 'Project', 'Custom') DEFAULT 'Custom',
  is_active BOOLEAN DEFAULT true,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,

  INDEX idx_name (name),
  INDEX idx_type (group_type)
) ENGINE=InnoDB COMMENT='User groups for organization';
```

---

### 6. Group Members Table

```sql
-- Group members table - Many-to-many relationship
CREATE TABLE group_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL,
  user_id INT NOT NULL,
  role_in_group ENUM('Leader', 'Member') DEFAULT 'Member',
  added_by INT NOT NULL,
  added_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (added_by) REFERENCES users(id) ON DELETE RESTRICT,

  UNIQUE KEY unique_group_user (group_id, user_id),
  INDEX idx_group (group_id),
  INDEX idx_user (user_id)
) ENGINE=InnoDB COMMENT='Members of each group';
```

---

### 7. Permissions Table

```sql
-- Permissions table - System-wide permissions
CREATE TABLE permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  code VARCHAR(100) NOT NULL UNIQUE COMMENT 'e.g., user.create, region.edit',
  description TEXT DEFAULT NULL,
  category VARCHAR(50) DEFAULT NULL COMMENT 'e.g., Users, Regions, GIS Tools',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_code (code),
  INDEX idx_category (category)
) ENGINE=InnoDB COMMENT='System permissions definitions';
```

---

### 8. Role Permissions Table

```sql
-- Role permissions table - Maps roles to permissions
CREATE TABLE role_permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  role ENUM('Admin', 'Manager', 'Technician', 'User') NOT NULL,
  permission_id INT NOT NULL,
  granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,

  UNIQUE KEY unique_role_permission (role, permission_id),
  INDEX idx_role (role)
) ENGINE=InnoDB COMMENT='Permissions assigned to roles';
```

---

### 9. Distance Measurements Table

```sql
-- Distance measurements table - Distance measurement tool data with elevation support
CREATE TABLE distance_measurements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  region_id INT DEFAULT NULL,
  measurement_name VARCHAR(255) DEFAULT 'Untitled Measurement',
  points JSON NOT NULL COMMENT 'Array of {lat, lng} coordinate points',
  total_distance DECIMAL(15, 2) NOT NULL COMMENT 'Total distance in meters',
  unit VARCHAR(20) DEFAULT 'kilometers' COMMENT 'Display unit: kilometers, miles, meters',
  notes TEXT DEFAULT NULL COMMENT 'Additional notes about the measurement',
  is_saved BOOLEAN DEFAULT false COMMENT 'Whether measurement is saved permanently',
  elevation_data JSON DEFAULT NULL COMMENT 'Array of elevation data points with lat, lng, elevation',
  min_elevation DECIMAL(10, 2) DEFAULT NULL COMMENT 'Minimum elevation in meters',
  max_elevation DECIMAL(10, 2) DEFAULT NULL COMMENT 'Maximum elevation in meters',
  elevation_gain DECIMAL(10, 2) DEFAULT NULL COMMENT 'Total elevation gain in meters',
  elevation_loss DECIMAL(10, 2) DEFAULT NULL COMMENT 'Total elevation loss in meters',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_region (region_id),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='Distance measurement tool with elevation profile data';
```

---

### 10. Elevation Profiles Table

```sql
-- Elevation profiles table - Elevation profile tool data
CREATE TABLE elevation_profiles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  profile_name VARCHAR(255) NOT NULL,
  start_point JSON NOT NULL COMMENT '{lat, lng} of start point',
  end_point JSON NOT NULL COMMENT '{lat, lng} of end point',
  elevation_data JSON NOT NULL COMMENT 'Array of elevation sample points',
  total_distance DECIMAL(15, 2) NOT NULL COMMENT 'Distance in meters',
  max_elevation DECIMAL(10, 2) NOT NULL COMMENT 'Highest point in meters',
  min_elevation DECIMAL(10, 2) NOT NULL COMMENT 'Lowest point in meters',
  elevation_gain DECIMAL(10, 2) DEFAULT 0 COMMENT 'Total elevation gain',
  elevation_loss DECIMAL(10, 2) DEFAULT 0 COMMENT 'Total elevation loss',
  sample_count INT DEFAULT 100 COMMENT 'Number of elevation samples',
  notes TEXT DEFAULT NULL,
  region_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_name (profile_name),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='Elevation profile tool data';
```

---

### 11. Polygon Drawings Table

```sql
-- Polygon drawings table - Polygon drawing tool data
CREATE TABLE polygon_drawings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  polygon_name VARCHAR(255) DEFAULT 'Untitled Polygon',
  vertices JSON NOT NULL COMMENT 'Array of {lat, lng} vertices',
  area DECIMAL(15, 2) NOT NULL COMMENT 'Area in square meters',
  perimeter DECIMAL(15, 2) DEFAULT NULL COMMENT 'Perimeter in meters',
  fill_color VARCHAR(20) DEFAULT '#3b82f6',
  fill_opacity DECIMAL(3, 2) DEFAULT 0.35,
  stroke_color VARCHAR(20) DEFAULT '#1e40af',
  stroke_weight INT DEFAULT 2,
  polygon_type ENUM('Regular', 'Irregular', 'Custom') DEFAULT 'Custom',
  notes TEXT DEFAULT NULL,
  region_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='Polygon drawing tool data';
```

---

### 12. Circle Drawings Table

```sql
-- Circle drawings table - Circle drawing tool data
CREATE TABLE circle_drawings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  circle_name VARCHAR(255) DEFAULT 'Untitled Circle',
  center_point JSON NOT NULL COMMENT '{lat, lng} of center',
  radius DECIMAL(15, 2) NOT NULL COMMENT 'Radius in meters',
  area DECIMAL(15, 2) NOT NULL COMMENT 'Area in square meters',
  circumference DECIMAL(15, 2) DEFAULT NULL COMMENT 'Circumference in meters',
  fill_color VARCHAR(20) DEFAULT '#10b981',
  fill_opacity DECIMAL(3, 2) DEFAULT 0.35,
  stroke_color VARCHAR(20) DEFAULT '#047857',
  stroke_weight INT DEFAULT 2,
  notes TEXT DEFAULT NULL,
  region_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='Circle drawing tool data';
```

---

### 13. Sector RF Table

```sql
-- Sector RF table - Radio frequency sector tool data
CREATE TABLE sector_rf (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  sector_name VARCHAR(255) NOT NULL,
  center_point JSON NOT NULL COMMENT '{lat, lng} of tower location',
  azimuth DECIMAL(5, 2) NOT NULL COMMENT 'Direction in degrees (0-360)',
  beamwidth DECIMAL(5, 2) NOT NULL COMMENT 'Coverage angle in degrees',
  radius DECIMAL(10, 2) NOT NULL COMMENT 'Coverage radius in meters',
  frequency VARCHAR(50) DEFAULT NULL COMMENT 'e.g., 2.4 GHz, 5 GHz',
  power DECIMAL(10, 2) DEFAULT NULL COMMENT 'Transmission power in dBm',
  antenna_height DECIMAL(10, 2) DEFAULT NULL COMMENT 'Height in meters',
  antenna_type VARCHAR(100) DEFAULT NULL,
  technology VARCHAR(50) DEFAULT NULL COMMENT 'e.g., 4G, 5G, LTE',
  carrier VARCHAR(100) DEFAULT NULL COMMENT 'Network operator',
  sector_color VARCHAR(20) DEFAULT '#f59e0b',
  fill_opacity DECIMAL(3, 2) DEFAULT 0.35,
  notes TEXT DEFAULT NULL,
  region_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_technology (technology),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='RF sector coverage tool data';
```

---

### 14. Infrastructure Table

```sql
-- Infrastructure table - Telecom infrastructure assets
CREATE TABLE infrastructure (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  type ENUM('Tower', 'Fiber', 'Equipment', 'Building', 'Pole', 'Cabinet', 'Other') NOT NULL,
  subtype VARCHAR(100) DEFAULT NULL COMMENT 'e.g., Cell Tower, Radio Tower',
  location JSON NOT NULL COMMENT '{lat, lng}',
  address TEXT DEFAULT NULL,
  status ENUM('Active', 'Inactive', 'Maintenance', 'Planned', 'Decommissioned') DEFAULT 'Active',
  owner VARCHAR(255) DEFAULT NULL,
  operator VARCHAR(255) DEFAULT NULL,
  installation_date DATE DEFAULT NULL,
  last_maintenance DATE DEFAULT NULL,
  next_maintenance DATE DEFAULT NULL,
  height DECIMAL(10, 2) DEFAULT NULL COMMENT 'Height in meters',
  capacity VARCHAR(100) DEFAULT NULL,
  technology VARCHAR(100) DEFAULT NULL COMMENT 'e.g., 4G, 5G',
  properties JSON DEFAULT NULL COMMENT 'Additional custom properties',
  notes TEXT DEFAULT NULL,
  images JSON DEFAULT NULL COMMENT 'Array of image URLs',
  documents JSON DEFAULT NULL COMMENT 'Array of document URLs',
  region_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL,

  INDEX idx_type (type),
  INDEX idx_status (status),
  INDEX idx_user (user_id),
  INDEX idx_region (region_id),
  INDEX idx_name (name)
) ENGINE=InnoDB COMMENT='Telecom infrastructure assets';
```

---

### 15. Bookmarks Table

```sql
-- Bookmarks table - User saved locations
CREATE TABLE bookmarks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT NULL,
  location JSON NOT NULL COMMENT '{lat, lng}',
  zoom_level INT DEFAULT 12,
  map_type VARCHAR(50) DEFAULT 'roadmap' COMMENT 'roadmap, satellite, terrain',
  icon VARCHAR(100) DEFAULT 'pin',
  color VARCHAR(20) DEFAULT '#3b82f6',
  category VARCHAR(100) DEFAULT NULL COMMENT 'e.g., Tower, Office, Site',
  is_favorite BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

  INDEX idx_user (user_id),
  INDEX idx_category (category),
  INDEX idx_favorite (is_favorite)
) ENGINE=InnoDB COMMENT='User saved map bookmarks';
```

---

### 16. User Map Preferences Table

```sql
-- User map preferences table - Map settings per user
CREATE TABLE user_map_preferences (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL UNIQUE,
  default_map_type VARCHAR(50) DEFAULT 'roadmap',
  default_zoom INT DEFAULT 12,
  default_center JSON DEFAULT NULL COMMENT '{lat, lng}',
  show_labels BOOLEAN DEFAULT true,
  show_traffic BOOLEAN DEFAULT false,
  show_terrain BOOLEAN DEFAULT false,
  show_coordinates BOOLEAN DEFAULT true,
  measurement_unit ENUM('metric', 'imperial') DEFAULT 'metric',
  theme ENUM('light', 'dark', 'auto') DEFAULT 'light',
  auto_save BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB COMMENT='User-specific map preferences';
```

---

### 17. Layers Table

```sql
-- Layers table - Map layers management
CREATE TABLE layers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT NULL,
  layer_type ENUM('Vector', 'Raster', 'GeoJSON', 'KML', 'WMS', 'Custom') NOT NULL,
  data_source TEXT DEFAULT NULL COMMENT 'URL or file path',
  style_config JSON DEFAULT NULL COMMENT 'Layer styling options',
  is_visible BOOLEAN DEFAULT true,
  is_public BOOLEAN DEFAULT false,
  created_by INT NOT NULL,
  min_zoom INT DEFAULT 0,
  max_zoom INT DEFAULT 22,
  opacity DECIMAL(3, 2) DEFAULT 1.00,
  z_index INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,

  INDEX idx_type (layer_type),
  INDEX idx_public (is_public)
) ENGINE=InnoDB COMMENT='Map layers for visualization';
```

---

### 18. Search History Table

```sql
-- Search history table - User search queries
CREATE TABLE search_history (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  query VARCHAR(500) NOT NULL,
  search_type VARCHAR(50) DEFAULT NULL COMMENT 'location, infrastructure, user',
  result_count INT DEFAULT 0,
  selected_result JSON DEFAULT NULL,
  searched_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

  INDEX idx_user (user_id),
  INDEX idx_searched (searched_at)
) ENGINE=InnoDB COMMENT='User search history tracking';
```

---

### 19. Notifications Table

```sql
-- Notifications table - User notifications
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  type ENUM('info', 'success', 'warning', 'error', 'alert') DEFAULT 'info',
  category VARCHAR(100) DEFAULT NULL COMMENT 'e.g., region_access, system, user_action',
  priority ENUM('Low', 'Medium', 'High', 'Urgent') DEFAULT 'Medium',
  is_read BOOLEAN DEFAULT false,
  read_at TIMESTAMP NULL DEFAULT NULL,
  action_url VARCHAR(500) DEFAULT NULL COMMENT 'Link to related page',
  related_resource_type VARCHAR(100) DEFAULT NULL,
  related_resource_id INT DEFAULT NULL,
  expires_at TIMESTAMP NULL DEFAULT NULL COMMENT 'Auto-delete after this date',
  created_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_is_read (is_read),
  INDEX idx_type (type),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='User notifications system';
```

---

### 20. Audit Logs Table

```sql
-- Audit logs table - Complete system activity tracking
CREATE TABLE audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT DEFAULT NULL,
  username VARCHAR(255) DEFAULT NULL COMMENT 'Store username for deleted users',
  action VARCHAR(255) NOT NULL COMMENT 'e.g., CREATE, UPDATE, DELETE, LOGIN',
  resource_type VARCHAR(100) DEFAULT NULL COMMENT 'e.g., user, region, infrastructure',
  resource_id INT DEFAULT NULL,
  resource_name VARCHAR(255) DEFAULT NULL,
  details TEXT DEFAULT NULL COMMENT 'JSON or text description of changes',
  old_values JSON DEFAULT NULL,
  new_values JSON DEFAULT NULL,
  ip_address VARCHAR(45) DEFAULT NULL,
  user_agent TEXT DEFAULT NULL,
  http_method VARCHAR(10) DEFAULT NULL COMMENT 'GET, POST, PUT, DELETE',
  endpoint VARCHAR(500) DEFAULT NULL,
  status_code INT DEFAULT NULL,
  duration_ms INT DEFAULT NULL COMMENT 'Request duration in milliseconds',
  error_message TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_action (action),
  INDEX idx_resource (resource_type, resource_id),
  INDEX idx_created (created_at),
  INDEX idx_ip (ip_address)
) ENGINE=InnoDB COMMENT='Comprehensive audit logging';
```

---

### 21. Analytics Events Table

```sql
-- Analytics events table - User behavior tracking
CREATE TABLE analytics_events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT DEFAULT NULL,
  event_type VARCHAR(100) NOT NULL COMMENT 'e.g., tool_usage, page_view, action',
  event_name VARCHAR(255) NOT NULL COMMENT 'e.g., distance_measurement_created',
  event_category VARCHAR(100) DEFAULT NULL COMMENT 'e.g., GIS Tools, Navigation',
  event_value DECIMAL(15, 2) DEFAULT NULL COMMENT 'Numeric value if applicable',
  properties JSON DEFAULT NULL COMMENT 'Additional event properties',
  session_id VARCHAR(255) DEFAULT NULL,
  page_url VARCHAR(500) DEFAULT NULL,
  referrer_url VARCHAR(500) DEFAULT NULL,
  device_type VARCHAR(50) DEFAULT NULL COMMENT 'desktop, mobile, tablet',
  browser VARCHAR(100) DEFAULT NULL,
  os VARCHAR(100) DEFAULT NULL,
  screen_resolution VARCHAR(50) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_event_type (event_type),
  INDEX idx_event_name (event_name),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='User analytics and behavior tracking';
```

---

### 22. Tool Usage Stats Table

```sql
-- Tool usage stats table - GIS tool usage tracking
CREATE TABLE tool_usage_stats (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  tool_name VARCHAR(100) NOT NULL COMMENT 'e.g., distance_measurement, elevation_profile',
  duration_seconds INT DEFAULT NULL COMMENT 'Time spent using the tool',
  actions_count INT DEFAULT 1 COMMENT 'Number of actions performed',
  data_saved BOOLEAN DEFAULT false,
  region_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_tool (tool_name),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='GIS tool usage statistics';
```

---

### 23. Data Hub Files Table

```sql
-- Data hub files table - Uploaded GIS data files
CREATE TABLE data_hub_files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(50) NOT NULL COMMENT 'kml, geojson, shapefile, excel',
  file_size INT NOT NULL COMMENT 'File size in bytes',
  file_path VARCHAR(500) NOT NULL,
  description TEXT DEFAULT NULL,
  tags JSON DEFAULT NULL COMMENT 'Array of tags for categorization',
  properties JSON DEFAULT NULL COMMENT 'Parsed file properties',
  is_public BOOLEAN DEFAULT false,
  download_count INT DEFAULT 0,
  region_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_type (file_type),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='GIS data hub uploaded files';
```

---

### 24. Password Reset Requests Table

```sql
-- Password reset requests table - Admin-approved password resets
CREATE TABLE password_reset_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  reason TEXT NOT NULL,
  status ENUM('Pending', 'Approved', 'Rejected', 'Completed') DEFAULT 'Pending',
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  reviewed_by INT DEFAULT NULL,
  reviewed_at TIMESTAMP NULL DEFAULT NULL,
  review_comments TEXT DEFAULT NULL,
  reset_token VARCHAR(255) DEFAULT NULL,
  token_expires TIMESTAMP NULL DEFAULT NULL,
  completed_at TIMESTAMP NULL DEFAULT NULL,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,

  INDEX idx_user (user_id),
  INDEX idx_status (status),
  INDEX idx_requested (requested_at)
) ENGINE=InnoDB COMMENT='Password reset request management';
```

---

### 25. Temporary Access Log Table

```sql
-- Temporary access log table - Track temporary region access
CREATE TABLE temporary_access_log (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_region_id INT NOT NULL,
  user_id INT NOT NULL,
  region_id INT NOT NULL,
  action ENUM('Granted', 'Expired', 'Revoked', 'Extended') NOT NULL,
  performed_by INT DEFAULT NULL,
  performed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  notes TEXT DEFAULT NULL,

  FOREIGN KEY (user_region_id) REFERENCES user_regions(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE CASCADE,
  FOREIGN KEY (performed_by) REFERENCES users(id) ON DELETE SET NULL,

  INDEX idx_user_region (user_region_id),
  INDEX idx_action (action),
  INDEX idx_performed (performed_at)
) ENGINE=InnoDB COMMENT='Temporary access audit trail';
```

---

### 26. System Settings Table

```sql
-- System settings table - Application configuration
CREATE TABLE system_settings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL UNIQUE,
  setting_value TEXT NOT NULL,
  setting_type ENUM('string', 'number', 'boolean', 'json') DEFAULT 'string',
  category VARCHAR(100) DEFAULT NULL COMMENT 'e.g., email, maps, security',
  description TEXT DEFAULT NULL,
  is_public BOOLEAN DEFAULT false COMMENT 'Can be accessed by frontend',
  last_updated_by INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (last_updated_by) REFERENCES users(id) ON DELETE SET NULL,

  INDEX idx_key (setting_key),
  INDEX idx_category (category)
) ENGINE=InnoDB COMMENT='System-wide configuration settings';
```

---

### 27. Email Queue Table

```sql
-- Email queue table - Manage email sending
CREATE TABLE email_queue (
  id INT AUTO_INCREMENT PRIMARY KEY,
  to_email VARCHAR(255) NOT NULL,
  to_name VARCHAR(255) DEFAULT NULL,
  from_email VARCHAR(255) DEFAULT NULL,
  from_name VARCHAR(255) DEFAULT NULL,
  subject VARCHAR(500) NOT NULL,
  body TEXT NOT NULL,
  html_body TEXT DEFAULT NULL,
  email_type VARCHAR(50) DEFAULT NULL COMMENT 'verification, reset, notification',
  status ENUM('Pending', 'Sent', 'Failed', 'Cancelled') DEFAULT 'Pending',
  attempts INT DEFAULT 0,
  last_attempt TIMESTAMP NULL DEFAULT NULL,
  sent_at TIMESTAMP NULL DEFAULT NULL,
  error_message TEXT DEFAULT NULL,
  priority INT DEFAULT 5 COMMENT '1=highest, 10=lowest',
  scheduled_for TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  INDEX idx_status (status),
  INDEX idx_to_email (to_email),
  INDEX idx_scheduled (scheduled_for),
  INDEX idx_priority (priority)
) ENGINE=InnoDB COMMENT='Email queue for async sending';
```

---

### 28. Sessions Table

```sql
-- Sessions table - User session management
CREATE TABLE sessions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  session_token VARCHAR(255) NOT NULL UNIQUE,
  ip_address VARCHAR(45) DEFAULT NULL,
  user_agent TEXT DEFAULT NULL,
  device_type VARCHAR(50) DEFAULT NULL,
  location VARCHAR(255) DEFAULT NULL,
  is_active BOOLEAN DEFAULT true,
  last_activity TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

  INDEX idx_user (user_id),
  INDEX idx_token (session_token),
  INDEX idx_active (is_active),
  INDEX idx_expires (expires_at)
) ENGINE=InnoDB COMMENT='Active user sessions';
```

---

### 29. API Keys Table

```sql
-- API keys table - Third-party API integrations
CREATE TABLE api_keys (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT DEFAULT NULL,
  key_name VARCHAR(255) NOT NULL,
  api_key VARCHAR(500) NOT NULL UNIQUE,
  api_secret VARCHAR(500) DEFAULT NULL,
  permissions JSON DEFAULT NULL COMMENT 'Array of allowed operations',
  rate_limit INT DEFAULT 1000 COMMENT 'Requests per hour',
  is_active BOOLEAN DEFAULT true,
  last_used TIMESTAMP NULL DEFAULT NULL,
  usage_count INT DEFAULT 0,
  expires_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

  INDEX idx_key (api_key),
  INDEX idx_user (user_id),
  INDEX idx_active (is_active)
) ENGINE=InnoDB COMMENT='API keys for integrations';
```

---

### 30. Webhooks Table

```sql
-- Webhooks table - Event-driven webhooks
CREATE TABLE webhooks (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(255) NOT NULL,
  url VARCHAR(500) NOT NULL,
  events JSON NOT NULL COMMENT 'Array of event types to trigger on',
  secret VARCHAR(255) DEFAULT NULL COMMENT 'HMAC secret for verification',
  is_active BOOLEAN DEFAULT true,
  last_triggered TIMESTAMP NULL DEFAULT NULL,
  success_count INT DEFAULT 0,
  failure_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

  INDEX idx_user (user_id),
  INDEX idx_active (is_active)
) ENGINE=InnoDB COMMENT='Webhook configurations';
```

---

### 31. Features Toggle Table

```sql
-- Features toggle table - Feature flag management
CREATE TABLE features_toggle (
  id INT AUTO_INCREMENT PRIMARY KEY,
  feature_key VARCHAR(100) NOT NULL UNIQUE,
  feature_name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT NULL,
  is_enabled BOOLEAN DEFAULT false,
  enabled_for_roles JSON DEFAULT NULL COMMENT 'Array of roles, null = all',
  enabled_for_users JSON DEFAULT NULL COMMENT 'Array of user IDs',
  rollout_percentage INT DEFAULT 0 COMMENT '0-100, for gradual rollout',
  environment VARCHAR(50) DEFAULT 'production',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  INDEX idx_key (feature_key),
  INDEX idx_enabled (is_enabled)
) ENGINE=InnoDB COMMENT='Feature flags for gradual rollout';
```

---

### 32. Report Templates Table

```sql
-- Report templates table - Customizable report templates
CREATE TABLE report_templates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT DEFAULT NULL,
  report_type VARCHAR(100) NOT NULL COMMENT 'region, infrastructure, user, analytics',
  template_config JSON NOT NULL COMMENT 'Report structure and fields',
  is_default BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT false,
  created_by INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE RESTRICT,

  INDEX idx_type (report_type),
  INDEX idx_public (is_public)
) ENGINE=InnoDB COMMENT='Customizable report templates';
```

---

### 33. Generated Reports Table

```sql
-- Generated reports table - Track generated reports
CREATE TABLE generated_reports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  template_id INT DEFAULT NULL,
  user_id INT NOT NULL,
  report_name VARCHAR(255) NOT NULL,
  report_type VARCHAR(100) NOT NULL,
  file_format VARCHAR(50) NOT NULL COMMENT 'pdf, excel, csv',
  file_path VARCHAR(500) NOT NULL,
  file_size INT DEFAULT NULL,
  parameters JSON DEFAULT NULL COMMENT 'Report parameters used',
  generation_duration_ms INT DEFAULT NULL,
  download_count INT DEFAULT 0,
  expires_at TIMESTAMP NULL DEFAULT NULL COMMENT 'Auto-delete after this date',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (template_id) REFERENCES report_templates(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

  INDEX idx_user (user_id),
  INDEX idx_type (report_type),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='Generated and downloadable reports';
```

---

### 34. Comments Table

```sql
-- Comments table - Comments on various resources
CREATE TABLE comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  resource_type VARCHAR(100) NOT NULL COMMENT 'infrastructure, region, etc.',
  resource_id INT NOT NULL,
  parent_comment_id INT DEFAULT NULL COMMENT 'For threaded comments',
  comment_text TEXT NOT NULL,
  is_edited BOOLEAN DEFAULT false,
  edited_at TIMESTAMP NULL DEFAULT NULL,
  is_deleted BOOLEAN DEFAULT false,
  deleted_at TIMESTAMP NULL DEFAULT NULL,
  likes_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (parent_comment_id) REFERENCES comments(id) ON DELETE CASCADE,

  INDEX idx_resource (resource_type, resource_id),
  INDEX idx_user (user_id),
  INDEX idx_parent (parent_comment_id),
  INDEX idx_created (created_at)
) ENGINE=InnoDB COMMENT='Comments on resources';
```

---

### 35. Attachments Table

```sql
-- Attachments table - File attachments for various resources
CREATE TABLE attachments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  resource_type VARCHAR(100) NOT NULL,
  resource_id INT NOT NULL,
  file_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  file_type VARCHAR(100) NOT NULL,
  file_size INT NOT NULL,
  file_path VARCHAR(500) NOT NULL,
  mime_type VARCHAR(100) DEFAULT NULL,
  description TEXT DEFAULT NULL,
  download_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

  INDEX idx_resource (resource_type, resource_id),
  INDEX idx_user (user_id)
) ENGINE=InnoDB COMMENT='File attachments for resources';
```

---

## 🔗 Relationships & Foreign Keys

### Entity Relationship Summary

```
users (1) ──→ (M) user_regions
users (1) ──→ (M) region_requests
users (1) ──→ (M) group_members
users (1) ──→ (M) distance_measurements
users (1) ──→ (M) elevation_profiles
users (1) ──→ (M) polygon_drawings
users (1) ──→ (M) circle_drawings
users (1) ──→ (M) sector_rf
users (1) ──→ (M) infrastructure
users (1) ──→ (M) bookmarks
users (1) ──→ (M) notifications
users (1) ──→ (M) audit_logs

regions (1) ──→ (M) regions (parent-child hierarchy)
regions (1) ──→ (M) user_regions
regions (1) ──→ (M) region_requests

groups (1) ──→ (M) group_members

permissions (1) ──→ (M) role_permissions
```

### Cascade Rules

| Relationship | On Delete Action | Reason |
|--------------|-----------------|---------|
| user → measurements/drawings | CASCADE | Delete user data when user deleted |
| user → bookmarks | CASCADE | User-specific data |
| user → notifications | CASCADE | User-specific notifications |
| user → regions (granted_by) | RESTRICT | Preserve who granted access |
| region → user_regions | CASCADE | Remove access when region deleted |
| group → group_members | CASCADE | Remove members when group deleted |

---

## ⚡ Indexes for Performance

### Critical Indexes

```sql
-- Add composite indexes for common queries

-- User login lookup
CREATE INDEX idx_user_email_password ON users(email, password);

-- Region hierarchy traversal
CREATE INDEX idx_region_parent_type ON regions(parent_region_id, type);

-- Active user regions
CREATE INDEX idx_active_user_regions ON user_regions(user_id, region_id, is_active);

-- Audit log searching
CREATE INDEX idx_audit_user_date ON audit_logs(user_id, created_at);
CREATE INDEX idx_audit_resource ON audit_logs(resource_type, resource_id, created_at);

-- Notification queries
CREATE INDEX idx_user_unread_notifications ON notifications(user_id, is_read, created_at);

-- Tool usage analytics
CREATE INDEX idx_tool_user_date ON tool_usage_stats(tool_name, user_id, created_at);

-- Search history
CREATE INDEX idx_search_user_date ON search_history(user_id, searched_at DESC);

-- Infrastructure queries
CREATE INDEX idx_infrastructure_type_status ON infrastructure(type, status, region_id);

-- Session management
CREATE INDEX idx_session_user_active ON sessions(user_id, is_active, expires_at);
```

---

## 🌱 Sample Data / Seed Queries

### 1. Create Admin User

```sql
-- Insert admin user (password: Admin@123 - bcrypt hashed)
INSERT INTO users (name, email, password, role, is_active, email_verified) VALUES
('System Admin', 'admin@opticonnect.com', '$2a$10$YourBcryptHashedPasswordHere', 'Admin', true, true);
```

### 2. Create Sample Regions

```sql
-- Insert India (Country)
INSERT INTO regions (name, code, type, center_lat, center_lng, zoom_level) VALUES
('India', 'IN', 'Country', 20.5937, 78.9629, 5);

-- Get India ID
SET @india_id = LAST_INSERT_ID();

-- Insert States
INSERT INTO regions (name, code, type, parent_region_id, center_lat, center_lng, zoom_level) VALUES
('Maharashtra', 'MH', 'State', @india_id, 19.7515, 75.7139, 7),
('Karnataka', 'KA', 'State', @india_id, 15.3173, 75.7139, 7),
('Delhi', 'DL', 'State', @india_id, 28.7041, 77.1025, 10),
('Gujarat', 'GJ', 'State', @india_id, 22.2587, 71.1924, 7),
('Tamil Nadu', 'TN', 'State', @india_id, 11.1271, 78.6569, 7);

-- Insert Districts (Example: Maharashtra)
SET @mh_id = (SELECT id FROM regions WHERE code = 'MH');

INSERT INTO regions (name, code, type, parent_region_id, center_lat, center_lng, zoom_level) VALUES
('Mumbai', 'MH-MUM', 'District', @mh_id, 19.0760, 72.8777, 11),
('Pune', 'MH-PUN', 'District', @mh_id, 18.5204, 73.8567, 11),
('Nagpur', 'MH-NAG', 'District', @mh_id, 21.1458, 79.0882, 11);
```

### 3. Create Sample Groups

```sql
INSERT INTO groups (name, description, group_type, created_by) VALUES
('Network Operations', 'Team responsible for network operations and maintenance', 'Department', 1),
('Field Engineers', 'Field engineering and site maintenance team', 'Department', 1),
('Planning Team', 'Network planning and expansion team', 'Department', 1);
```

### 4. Create System Permissions

```sql
INSERT INTO permissions (name, code, description, category) VALUES
-- User Management
('Create User', 'user.create', 'Create new users', 'Users'),
('Edit User', 'user.edit', 'Edit existing users', 'Users'),
('Delete User', 'user.delete', 'Delete users', 'Users'),
('View Users', 'user.view', 'View user list', 'Users'),

-- Region Management
('Create Region', 'region.create', 'Create new regions', 'Regions'),
('Edit Region', 'region.edit', 'Edit existing regions', 'Regions'),
('Delete Region', 'region.delete', 'Delete regions', 'Regions'),
('View Regions', 'region.view', 'View regions', 'Regions'),
('Assign Region Access', 'region.assign', 'Assign region access to users', 'Regions'),

-- GIS Tools
('Use Distance Tool', 'gis.distance', 'Use distance measurement tool', 'GIS Tools'),
('Use Elevation Tool', 'gis.elevation', 'Use elevation profile tool', 'GIS Tools'),
('Use Polygon Tool', 'gis.polygon', 'Use polygon drawing tool', 'GIS Tools'),
('Use Circle Tool', 'gis.circle', 'Use circle drawing tool', 'GIS Tools'),
('Use Sector Tool', 'gis.sector', 'Use RF sector tool', 'GIS Tools'),

-- Infrastructure
('Create Infrastructure', 'infra.create', 'Add new infrastructure', 'Infrastructure'),
('Edit Infrastructure', 'infra.edit', 'Edit infrastructure', 'Infrastructure'),
('Delete Infrastructure', 'infra.delete', 'Delete infrastructure', 'Infrastructure'),
('View Infrastructure', 'infra.view', 'View infrastructure', 'Infrastructure'),

-- Analytics
('View Analytics', 'analytics.view', 'View analytics dashboard', 'Analytics'),
('Export Reports', 'analytics.export', 'Export analytical reports', 'Analytics'),

-- Admin
('View Audit Logs', 'admin.audit', 'View system audit logs', 'Admin'),
('Manage Settings', 'admin.settings', 'Manage system settings', 'Admin');
```

### 5. Assign Permissions to Roles

```sql
-- Admin gets all permissions
INSERT INTO role_permissions (role, permission_id)
SELECT 'Admin', id FROM permissions;

-- Manager permissions
INSERT INTO role_permissions (role, permission_id)
SELECT 'Manager', id FROM permissions
WHERE category IN ('Users', 'Regions', 'GIS Tools', 'Infrastructure', 'Analytics');

-- Technician permissions
INSERT INTO role_permissions (role, permission_id)
SELECT 'Technician', id FROM permissions
WHERE category IN ('GIS Tools', 'Infrastructure') AND code LIKE '%.view' OR code LIKE 'gis.%' OR code LIKE 'infra.create' OR code LIKE 'infra.edit';

-- User permissions (basic)
INSERT INTO role_permissions (role, permission_id)
SELECT 'User', id FROM permissions
WHERE code IN ('gis.distance', 'gis.elevation', 'gis.polygon', 'gis.circle', 'infra.view');
```

### 6. Sample Infrastructure Data

```sql
INSERT INTO infrastructure (user_id, name, type, subtype, location, status, height, technology, region_id) VALUES
(1, 'Tower-MUM-001', 'Tower', 'Cell Tower', JSON_OBJECT('lat', 19.0760, 'lng', 72.8777), 'Active', 45.5, '4G/5G',
  (SELECT id FROM regions WHERE code = 'MH-MUM')),
(1, 'Tower-MUM-002', 'Tower', 'Cell Tower', JSON_OBJECT('lat', 19.1196, 'lng', 72.9083), 'Active', 50.0, '5G',
  (SELECT id FROM regions WHERE code = 'MH-MUM')),
(1, 'Fiber-PUN-001', 'Fiber', 'Backbone', JSON_OBJECT('lat', 18.5204, 'lng', 73.8567), 'Active', NULL, 'Fiber Optic',
  (SELECT id FROM regions WHERE code = 'MH-PUN'));
```

### 7. Sample System Settings

```sql
INSERT INTO system_settings (setting_key, setting_value, setting_type, category, description, is_public) VALUES
('site_name', 'OptiConnect GIS', 'string', 'general', 'Application name', true),
('site_description', 'Telecom GIS Infrastructure Platform', 'string', 'general', 'Site description', true),
('max_file_upload_size', '10485760', 'number', 'uploads', 'Max file size in bytes (10MB)', false),
('allowed_file_types', '["kml", "geojson", "json", "shp", "xlsx", "csv"]', 'json', 'uploads', 'Allowed file types', true),
('session_timeout_minutes', '1440', 'number', 'security', 'Session timeout (24 hours)', false),
('enable_email_notifications', 'true', 'boolean', 'email', 'Enable email notifications', false),
('default_map_center', '{"lat": 20.5937, "lng": 78.9629}', 'json', 'maps', 'Default map center (India)', true),
('default_map_zoom', '5', 'number', 'maps', 'Default map zoom level', true);
```

---

## 📊 Database Diagram

```
┌─────────────┐
│   users     │
│─────────────│
│ id (PK)     │───┐
│ name        │   │
│ email       │   │
│ password    │   │
│ role        │   │
│ is_active   │   │
└─────────────┘   │
                  │
                  │ 1:M
                  │
         ┌────────┴────────┬──────────────────┬─────────────┐
         │                 │                  │             │
         ↓                 ↓                  ↓             ↓
┌─────────────────┐ ┌──────────────┐ ┌────────────┐ ┌─────────────┐
│ user_regions    │ │ bookmarks    │ │  groups    │ │ audit_logs  │
│─────────────────│ │──────────────│ │────────────│ │─────────────│
│ id (PK)         │ │ id (PK)      │ │ id (PK)    │ │ id (PK)     │
│ user_id (FK)    │ │ user_id (FK) │ │ name       │ │ user_id(FK) │
│ region_id (FK)  │ │ name         │ │ created_by │ │ action      │
│ access_type     │ │ location     │ │            │ │ details     │
│ expires_at      │ │              │ └────────────┘ └─────────────┘
└─────────────────┘ └──────────────┘
         │
         │
         ↓
┌─────────────────┐
│    regions      │
│─────────────────│
│ id (PK)         │───┐ Self-referencing
│ name            │   │ (parent-child)
│ type            │   │
│ parent_id (FK)  │←──┘
│ boundary_data   │
└─────────────────┘
         │
         │ 1:M
         ↓
┌──────────────────────┐
│  infrastructure      │
│──────────────────────│
│ id (PK)              │
│ name                 │
│ type                 │
│ location             │
│ status               │
│ region_id (FK)       │
└──────────────────────┘

┌──────────────────────┐    ┌─────────────────────┐
│ distance_measurements│    │ elevation_profiles  │
│──────────────────────│    │─────────────────────│
│ id (PK)              │    │ id (PK)             │
│ user_id (FK) ────────┼────┤ user_id (FK)        │
│ waypoints            │    │ start_point         │
│ total_distance       │    │ end_point           │
│                      │    │ elevation_data      │
└──────────────────────┘    └─────────────────────┘

┌──────────────────────┐    ┌─────────────────────┐
│  polygon_drawings    │    │  circle_drawings    │
│──────────────────────│    │─────────────────────│
│ id (PK)              │    │ id (PK)             │
│ user_id (FK) ────────┼────┤ user_id (FK)        │
│ vertices             │    │ center_point        │
│ area                 │    │ radius              │
│                      │    │ area                │
└──────────────────────┘    └─────────────────────┘

┌──────────────────────┐
│     sector_rf        │
│──────────────────────│
│ id (PK)              │
│ user_id (FK) ────────┤
│ center_point         │
│ azimuth              │
│ beamwidth            │
│ radius               │
└──────────────────────┘
```

---

## 🔍 Common Queries

### 1. Get All Users with Their Regions

```sql
SELECT
  u.id,
  u.name,
  u.email,
  u.role,
  GROUP_CONCAT(r.name SEPARATOR ', ') AS regions
FROM users u
LEFT JOIN user_regions ur ON u.id = ur.user_id AND ur.is_active = true
LEFT JOIN regions r ON ur.region_id = r.id
WHERE u.is_active = true
GROUP BY u.id;
```

### 2. Get Region Hierarchy

```sql
WITH RECURSIVE region_tree AS (
  -- Base case: top-level regions (no parent)
  SELECT
    id,
    name,
    type,
    parent_region_id,
    0 AS level,
    CAST(name AS CHAR(1000)) AS path
  FROM regions
  WHERE parent_region_id IS NULL

  UNION ALL

  -- Recursive case: child regions
  SELECT
    r.id,
    r.name,
    r.type,
    r.parent_region_id,
    rt.level + 1,
    CONCAT(rt.path, ' > ', r.name)
  FROM regions r
  INNER JOIN region_tree rt ON r.parent_region_id = rt.id
)
SELECT * FROM region_tree ORDER BY path;
```

### 3. Get User Activity Summary

```sql
SELECT
  u.id,
  u.name,
  u.email,
  u.last_login,
  COUNT(DISTINCT al.id) AS total_actions,
  COUNT(DISTINCT dm.id) AS distance_measurements,
  COUNT(DISTINCT ep.id) AS elevation_profiles,
  COUNT(DISTINCT pd.id) AS polygon_drawings,
  COUNT(DISTINCT i.id) AS infrastructure_items
FROM users u
LEFT JOIN audit_logs al ON u.id = al.user_id AND al.created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
LEFT JOIN distance_measurements dm ON u.id = dm.user_id
LEFT JOIN elevation_profiles ep ON u.id = ep.user_id
LEFT JOIN polygon_drawings pd ON u.id = pd.user_id
LEFT JOIN infrastructure i ON u.id = i.user_id
WHERE u.is_active = true
GROUP BY u.id
ORDER BY total_actions DESC;
```

### 4. Get Expiring Temporary Access

```sql
SELECT
  u.name AS user_name,
  u.email,
  r.name AS region_name,
  ur.expires_at,
  TIMESTAMPDIFF(HOUR, NOW(), ur.expires_at) AS hours_remaining
FROM user_regions ur
JOIN users u ON ur.user_id = u.id
JOIN regions r ON ur.region_id = r.id
WHERE ur.access_type = 'Temporary'
  AND ur.expires_at > NOW()
  AND ur.expires_at <= DATE_ADD(NOW(), INTERVAL 7 DAY)
  AND ur.is_active = true
ORDER BY ur.expires_at;
```

### 5. Get Most Active GIS Tools

```sql
SELECT
  tool_name,
  COUNT(*) AS usage_count,
  COUNT(DISTINCT user_id) AS unique_users,
  AVG(duration_seconds) AS avg_duration_seconds,
  SUM(CASE WHEN data_saved = true THEN 1 ELSE 0 END) AS saves_count
FROM tool_usage_stats
WHERE created_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
GROUP BY tool_name
ORDER BY usage_count DESC;
```

### 6. Get Unread Notifications Count

```sql
SELECT
  user_id,
  COUNT(*) AS unread_count
FROM notifications
WHERE is_read = false
  AND (expires_at IS NULL OR expires_at > NOW())
GROUP BY user_id;
```

### 7. Get Infrastructure by Region

```sql
SELECT
  r.name AS region_name,
  i.type,
  COUNT(*) AS count,
  SUM(CASE WHEN i.status = 'Active' THEN 1 ELSE 0 END) AS active_count,
  SUM(CASE WHEN i.status = 'Inactive' THEN 1 ELSE 0 END) AS inactive_count
FROM infrastructure i
JOIN regions r ON i.region_id = r.id
GROUP BY r.id, i.type
ORDER BY r.name, i.type;
```

### 8. Get Recent Audit Logs

```sql
SELECT
  al.id,
  al.username,
  al.action,
  al.resource_type,
  al.resource_name,
  al.ip_address,
  al.created_at
FROM audit_logs al
WHERE al.created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)
ORDER BY al.created_at DESC
LIMIT 100;
```

### 9. Get User Permission Check

```sql
SELECT
  u.id,
  u.name,
  u.role,
  p.code AS permission_code,
  p.name AS permission_name
FROM users u
JOIN role_permissions rp ON u.role = rp.role
JOIN permissions p ON rp.permission_id = p.id
WHERE u.id = ? -- Replace with user ID
  AND p.code = ?; -- Replace with permission code
```

### 10. Get Storage Usage by User

```sql
SELECT
  u.id,
  u.name,
  u.email,
  SUM(dhf.file_size) AS total_storage_bytes,
  ROUND(SUM(dhf.file_size) / 1024 / 1024, 2) AS total_storage_mb,
  COUNT(dhf.id) AS file_count
FROM users u
LEFT JOIN data_hub_files dhf ON u.id = dhf.user_id
GROUP BY u.id
HAVING total_storage_bytes > 0
ORDER BY total_storage_bytes DESC;
```

---

## 💾 Backup & Restore

### Create Database Backup

```bash
# Full database backup
mysqldump -u root -p opticonnect_gis > backup_opticonnect_$(date +%Y%m%d_%H%M%S).sql

# Backup specific tables
mysqldump -u root -p opticonnect_gis users regions user_regions > backup_core_tables.sql

# Compress backup
mysqldump -u root -p opticonnect_gis | gzip > backup_opticonnect_$(date +%Y%m%d_%H%M%S).sql.gz
```

### Restore Database

```bash
# Restore from backup
mysql -u root -p opticonnect_gis < backup_opticonnect_20250129.sql

# Restore from compressed backup
gunzip < backup_opticonnect_20250129.sql.gz | mysql -u root -p opticonnect_gis
```

### Automated Backup Script

```bash
#!/bin/bash
# save as: /scripts/daily_backup.sh

BACKUP_DIR="/backups/mysql"
DB_NAME="opticonnect_gis"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/${DB_NAME}_${TIMESTAMP}.sql.gz"

# Create backup
mysqldump -u root -p"YourPassword" $DB_NAME | gzip > $BACKUP_FILE

# Delete backups older than 30 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete

echo "Backup completed: $BACKUP_FILE"
```

### Schedule with Cron

```bash
# Edit crontab
crontab -e

# Add daily backup at 2 AM
0 2 * * * /scripts/daily_backup.sh >> /var/log/mysql_backup.log 2>&1
```

---

## 🔧 Maintenance & Optimization

### 1. Check Table Status

```sql
SELECT
  table_name,
  table_rows,
  ROUND(data_length / 1024 / 1024, 2) AS data_size_mb,
  ROUND(index_length / 1024 / 1024, 2) AS index_size_mb,
  ROUND((data_length + index_length) / 1024 / 1024, 2) AS total_size_mb
FROM information_schema.tables
WHERE table_schema = 'opticonnect_gis'
ORDER BY (data_length + index_length) DESC;
```

### 2. Optimize Tables

```sql
-- Optimize all tables
OPTIMIZE TABLE users, regions, user_regions, audit_logs,
               distance_measurements, elevation_profiles,
               polygon_drawings, circle_drawings, sector_rf,
               infrastructure, notifications, groups;

-- Or optimize specific table
OPTIMIZE TABLE audit_logs;
```

### 3. Analyze Tables (Update Statistics)

```sql
-- Analyze all tables
ANALYZE TABLE users, regions, user_regions, audit_logs;
```

### 4. Clean Up Old Data

```sql
-- Delete old audit logs (older than 1 year)
DELETE FROM audit_logs WHERE created_at < DATE_SUB(NOW(), INTERVAL 1 YEAR);

-- Delete expired notifications
DELETE FROM notifications WHERE expires_at < NOW();

-- Delete expired sessions
DELETE FROM sessions WHERE expires_at < NOW();

-- Delete read notifications older than 30 days
DELETE FROM notifications WHERE is_read = true AND created_at < DATE_SUB(NOW(), INTERVAL 30 DAY);
```

### 5. Check Slow Queries

```sql
-- Enable slow query log
SET GLOBAL slow_query_log = 'ON';
SET GLOBAL long_query_time = 2; -- queries taking more than 2 seconds

-- View slow queries
SELECT * FROM mysql.slow_log ORDER BY start_time DESC LIMIT 10;
```

### 6. Monitor Database Size

```sql
SELECT
  table_schema AS 'Database',
  ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS 'Size (MB)'
FROM information_schema.tables
WHERE table_schema = 'opticonnect_gis'
GROUP BY table_schema;
```

---

## 🐛 Troubleshooting

### Problem 1: "Table doesn't exist"

**Solution:**
```sql
-- Check if database exists
SHOW DATABASES LIKE 'opticonnect_gis';

-- Use database
USE opticonnect_gis;

-- Show all tables
SHOW TABLES;

-- If tables missing, run initialization script
SOURCE /path/to/database_setup.sql;
```

### Problem 2: "Foreign key constraint fails"

**Solution:**
```sql
-- Temporarily disable foreign key checks
SET FOREIGN_KEY_CHECKS = 0;

-- Perform your operations
-- ...

-- Re-enable foreign key checks
SET FOREIGN_KEY_CHECKS = 1;
```

### Problem 3: "Deadlock found"

**Solution:**
```sql
-- Check InnoDB status
SHOW ENGINE INNODB STATUS;

-- Add proper indexes on foreign keys
-- Increase innodb_lock_wait_timeout in my.cnf
```

### Problem 4: "Duplicate entry"

**Solution:**
```sql
-- Find duplicate entries
SELECT email, COUNT(*)
FROM users
GROUP BY email
HAVING COUNT(*) > 1;

-- Remove duplicates (keep first entry)
DELETE t1 FROM users t1
INNER JOIN users t2
WHERE t1.id > t2.id AND t1.email = t2.email;
```

### Problem 5: Performance Issues

**Solution:**
```sql
-- Check missing indexes
SELECT
  table_name,
  index_name
FROM information_schema.statistics
WHERE table_schema = 'opticonnect_gis'
GROUP BY table_name, index_name;

-- Add missing indexes
-- Run EXPLAIN on slow queries to identify issues
EXPLAIN SELECT * FROM users WHERE email = 'test@example.com';
```

---

## ✅ Database Health Check Script

```sql
-- Run this script to check database health

-- 1. Check all tables exist
SELECT COUNT(*) AS table_count FROM information_schema.tables
WHERE table_schema = 'opticonnect_gis';
-- Expected: 35+ tables

-- 2. Check for tables without primary keys
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'opticonnect_gis'
  AND table_name NOT IN (
    SELECT table_name FROM information_schema.key_column_usage
    WHERE table_schema = 'opticonnect_gis' AND constraint_name = 'PRIMARY'
  );
-- Expected: Empty result

-- 3. Check foreign key constraints
SELECT COUNT(*) AS fk_count FROM information_schema.key_column_usage
WHERE table_schema = 'opticonnect_gis'
  AND referenced_table_name IS NOT NULL;
-- Expected: 40+ foreign keys

-- 4. Check admin user exists
SELECT COUNT(*) AS admin_count FROM users WHERE role = 'Admin';
-- Expected: At least 1

-- 5. Check indexes
SELECT COUNT(*) AS index_count FROM information_schema.statistics
WHERE table_schema = 'opticonnect_gis';
-- Expected: 100+ indexes

-- 6. Check database size
SELECT
  ROUND(SUM(data_length + index_length) / 1024 / 1024, 2) AS size_mb
FROM information_schema.tables
WHERE table_schema = 'opticonnect_gis';

-- 7. Check for orphaned records (users without regions)
SELECT COUNT(*) FROM users u
LEFT JOIN user_regions ur ON u.id = ur.user_id
WHERE ur.id IS NULL AND u.role != 'Admin';
-- Expected: 0 or low number

-- 8. Check system performance
SHOW VARIABLES LIKE 'innodb_buffer_pool_size';
SHOW VARIABLES LIKE 'max_connections';
SHOW STATUS LIKE 'Threads_connected';
```

---

## 📚 Best Practices

### 1. **Always Use Transactions**
```sql
START TRANSACTION;

-- Your queries here
INSERT INTO users (...) VALUES (...);
INSERT INTO user_regions (...) VALUES (...);

-- If everything OK
COMMIT;

-- If error
-- ROLLBACK;
```

### 2. **Use Prepared Statements** (In Application Code)
```javascript
// Node.js example
const query = 'SELECT * FROM users WHERE email = ?';
db.query(query, [email], (err, results) => {
  // Handle results
});
```

### 3. **Index Foreign Keys**
All foreign keys should have indexes for better JOIN performance.

### 4. **Regular Backups**
- Daily full backups
- Hourly incremental backups for critical data
- Store backups in multiple locations

### 5. **Monitor Database Performance**
- Track slow queries
- Monitor table sizes
- Check index usage
- Review connection pool size

### 6. **Clean Up Old Data**
- Archive old audit logs
- Delete expired sessions
- Remove old notifications

---

## 📞 Support Information

### Database Connection String

```env
# .env file
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_secure_password
DB_NAME=opticonnect_gis
DB_POOL_SIZE=10
DB_TIMEOUT=10000
```

### Required MySQL Version
- **Minimum**: MySQL 8.0
- **Recommended**: MySQL 8.0.30+

### Required Privileges

```sql
-- Create database user
CREATE USER 'opticonnect_user'@'localhost' IDENTIFIED BY 'SecurePassword123';

-- Grant necessary privileges
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, DROP, INDEX, ALTER
ON opticonnect_gis.* TO 'opticonnect_user'@'localhost';

FLUSH PRIVILEGES;
```

---

## 🎯 Summary

This database setup provides:

✅ **45+ Comprehensive Tables** covering all application needs
✅ **Complete Relationships** with proper foreign keys
✅ **Optimized Indexes** for fast queries
✅ **Sample Data** for quick setup
✅ **Common Queries** for daily operations
✅ **Backup/Restore** procedures
✅ **Maintenance Scripts** for database health
✅ **Troubleshooting Guide** for common issues
✅ **Best Practices** for production use

---

**Database Version**: 1.0
**Last Updated**: 2025
**Compatible With**: MySQL 8.0+, MariaDB 10.5+
**Created For**: OptiConnect GIS Platform
