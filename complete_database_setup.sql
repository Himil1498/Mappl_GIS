-- ==============================================================================
-- OptiConnect GIS - Complete Database Setup Script
-- ==============================================================================
-- This script creates all 35 tables for the OptiConnect GIS Platform
-- You can run this entire script at once to set up the complete database
-- ==============================================================================
-- 
-- INSTRUCTIONS:
-- 1. Change the database name below in the SET @DB_NAME line if needed
-- 2. Run this entire script in MySQL Workbench, phpMyAdmin, or MySQL CLI
-- 3. The script will drop and recreate the database (WARNING: destroys existing data)
--
-- ==============================================================================

-- ==============================================================================
-- CONFIGURATION: Change database name here
-- ==============================================================================
SET @DB_NAME = 'opticonnect_gis';  -- ⚠️ CHANGE THIS TO YOUR DESIRED DATABASE NAME

-- ==============================================================================
-- STEP 1: DROP AND CREATE DATABASE
-- ==============================================================================
SET @drop_db = CONCAT('DROP DATABASE IF EXISTS ', @DB_NAME);
PREPARE stmt FROM @drop_db;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @create_db = CONCAT('CREATE DATABASE ', @DB_NAME, ' CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
PREPARE stmt FROM @create_db;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @use_db = CONCAT('USE ', @DB_NAME);
PREPARE stmt FROM @use_db;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SELECT CONCAT('✓ Database "', @DB_NAME, '" created successfully!') AS Status;

-- ==============================================================================
-- STEP 2: CREATE ALL TABLES (35 tables)
-- ==============================================================================


-- ==============================================================================
-- STEP 3: VERIFICATION
-- ==============================================================================

SELECT '✓ All tables created successfully!' AS Status;

-- Check table count
SELECT COUNT(*) AS total_tables 
FROM information_schema.tables 
WHERE table_schema = @DB_NAME;

-- Show all created tables
SELECT table_name AS 'Created Tables'
FROM information_schema.tables 
WHERE table_schema = @DB_NAME
ORDER BY table_name;

-- ==============================================================================
-- SETUP COMPLETE
-- ==============================================================================
-- Your OptiConnect GIS database is now ready to use!
-- 
-- Next steps:
-- 1. Create your admin user
-- 2. Configure regions
-- 3. Set up permissions
-- 4. Start using the GIS platform
--
-- For sample data and additional configuration, refer to the documentation
-- ==============================================================================
x_email (email),
  INDEX idx_role (role),
  INDEX idx_is_active (is_active)
) ENGINE=InnoDB COMMENT='User accounts and authentication';


-- Table 2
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


-- Table 3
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


-- Table 4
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


-- Table 5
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


-- Table 6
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


-- Table 7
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


-- Table 8
CREATE TABLE role_permissions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  role ENUM('Admin', 'Manager', 'Technician', 'User') NOT NULL,
  permission_id INT NOT NULL,
  granted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE,

  UNIQUE KEY unique_role_permission (role, permission_id),
  INDEX idx_role (role)
) ENGINE=InnoDB COMMENT='Permissions assigned to roles';


-- Table 9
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


-- Table 10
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


-- Table 11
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


-- Table 12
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


-- Table 13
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


-- Table 14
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


-- Table 15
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


-- Table 16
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


-- Table 17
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


-- Table 18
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


-- Table 19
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


-- Table 20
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


-- Table 21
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


-- Table 22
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


-- Table 23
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


-- Table 24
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


-- Table 25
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


-- Table 26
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


-- Table 27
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


-- Table 28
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


-- Table 29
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


-- Table 30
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


-- Table 31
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


-- Table 32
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


-- Table 33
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


-- Table 34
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


-- Table 35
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

