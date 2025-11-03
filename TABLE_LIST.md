# Complete Table List - OptiConnect GIS Database

## Quick Reference: All 35 Tables

| # | Table Name | Purpose | Key Features |
|---|------------|---------|--------------|
| 1 | `users` | User accounts & authentication | Email verification, password reset, role-based access |
| 2 | `regions` | Geographic regions hierarchy | Hierarchical structure, GeoJSON boundaries, center coordinates |
| 3 | `user_regions` | User-region access mapping | Temporary/permanent access, expiration tracking |
| 4 | `region_requests` | Region access requests | Approval workflow, review comments |
| 5 | `groups` | User groups | Department/project organization |
| 6 | `group_members` | Group membership | Leader/member roles |
| 7 | `permissions` | System permissions | Permission codes, categories |
| 8 | `role_permissions` | Role-permission mapping | Links roles to permissions |
| 9 | `distance_measurements` | Distance tool data | Elevation support, waypoints, units |
| 10 | `elevation_profiles` | Elevation profiles | Min/max elevation, gain/loss tracking |
| 11 | `polygon_drawings` | Polygon drawings | Area, perimeter, custom styling |
| 12 | `circle_drawings` | Circle drawings | Radius, area, circumference |
| 13 | `sector_rf` | RF sector coverage | Azimuth, beamwidth, frequency, power |
| 14 | `infrastructure` | Telecom infrastructure | Towers, fiber, equipment tracking |
| 15 | `bookmarks` | Saved map locations | User favorites, categorization |
| 16 | `user_map_preferences` | User map settings | Default view, theme, units |
| 17 | `layers` | Map layers | Vector/raster, GeoJSON, KML, WMS |
| 18 | `search_history` | Search tracking | Query history, result selection |
| 19 | `notifications` | User notifications | Priority levels, expiration, read status |
| 20 | `audit_logs` | System activity logs | Complete audit trail, IP tracking |
| 21 | `analytics_events` | User behavior tracking | Event types, properties, sessions |
| 22 | `tool_usage_stats` | GIS tool usage | Duration, action counts |
| 23 | `data_hub_files` | Uploaded GIS files | KML, GeoJSON, shapefiles, Excel |
| 24 | `password_reset_requests` | Password reset workflow | Admin approval required |
| 25 | `temporary_access_log` | Temporary access audit | Grant/revoke/expire tracking |
| 26 | `system_settings` | App configuration | Key-value pairs, categories |
| 27 | `email_queue` | Email sending queue | Async email processing, retry logic |
| 28 | `sessions` | Active sessions | Session tokens, expiration |
| 29 | `api_keys` | API key management | Rate limiting, permissions |
| 30 | `webhooks` | Webhook integrations | Event triggers, retry policies |
| 31 | `features_toggle` | Feature flags | Enable/disable features, rollout control |
| 32 | `report_templates` | Report templates | Custom report definitions |
| 33 | `generated_reports` | Report history | Generated report tracking |
| 34 | `comments` | Comments system | Threaded comments, mentions |
| 35 | `attachments` | File attachments | Support for various entities |

## Tables by Category

### 👥 User Management (8 tables)
- users
- groups
- group_members
- permissions
- role_permissions
- sessions
- api_keys
- user_map_preferences

### 🗺️ Geographic & Regions (4 tables)
- regions
- user_regions
- region_requests
- temporary_access_log

### 🛠️ GIS Tools (7 tables)
- distance_measurements
- elevation_profiles
- polygon_drawings
- circle_drawings
- sector_rf
- bookmarks
- layers

### 🏗️ Infrastructure (1 table)
- infrastructure

### 📊 Analytics & Tracking (3 tables)
- audit_logs
- analytics_events
- tool_usage_stats

### 💬 Communication & Notifications (3 tables)
- notifications
- email_queue
- comments

### 📁 Data Management (2 tables)
- data_hub_files
- attachments

### ⚙️ System & Configuration (4 tables)
- system_settings
- features_toggle
- webhooks
- password_reset_requests

### 📈 Reports (2 tables)
- report_templates
- generated_reports

### 🔍 Search & History (1 table)
- search_history

## Key Relationships

### Core Dependencies
```
users
  ├── user_regions (requires users, regions)
  ├── groups (created by users)
  ├── group_members (users in groups)
  ├── sessions (user sessions)
  └── all measurement tables

regions
  ├── user_regions (links users to regions)
  ├── region_requests
  └── all measurement tables (optional region link)
```

### Foreign Key Summary
- **Total Foreign Keys**: ~60+
- **CASCADE deletes**: User data, group memberships, sessions
- **SET NULL deletes**: Created_by fields, optional references
- **RESTRICT deletes**: Critical references (granted_by, reviewed_by)

## Index Summary

### Performance Optimizations
- **Primary Keys**: All 35 tables
- **Foreign Key Indexes**: All foreign keys indexed
- **Search Indexes**: Email, codes, names, timestamps
- **Composite Indexes**: Multi-column for complex queries

### Key Indexed Fields
- Email addresses (users)
- Region codes (regions)
- User IDs (all user-related tables)
- Timestamps (created_at, updated_at)
- Status fields (is_active, status enums)
- Resource types and IDs (audit_logs)

## Data Types Used

### Numeric
- `INT` - IDs, counts, integers
- `DECIMAL(15,2)` - Measurements, coordinates
- `DECIMAL(10,8)` - High-precision latitude
- `DECIMAL(11,8)` - High-precision longitude

### Text
- `VARCHAR(255)` - Names, short text
- `VARCHAR(500)` - URLs, paths
- `TEXT` - Long text, descriptions
- `JSON` - Structured data, arrays, objects

### Date/Time
- `TIMESTAMP` - Automatic timestamps
- `DATETIME` - Specific date/time values
- `DATE` - Date-only fields

### Enums
- Role types (Admin, Manager, Technician, User)
- Status values (Active, Inactive, etc.)
- Access types (Permanent, Temporary)
- Many domain-specific enums

## Storage Estimates

### Expected Database Size
- **Empty Database**: ~5-10 MB
- **Small Usage** (100 users, 1K records): ~50-100 MB
- **Medium Usage** (1K users, 100K records): ~500 MB - 1 GB
- **Large Usage** (10K users, 1M+ records): 5-10 GB+

### High-Growth Tables
1. `audit_logs` - Grows rapidly with activity
2. `analytics_events` - Large volume of events
3. `notifications` - Many notifications per user
4. `search_history` - Tracks all searches
5. `distance_measurements` - Grows with tool usage

### Maintenance Recommendations
- Archive `audit_logs` older than 1 year
- Delete read `notifications` older than 30 days
- Clean `sessions` expired entries daily
- Purge `search_history` older than 6 months
- Rotate `analytics_events` periodically

---

**Total Tables**: 35  
**Total Foreign Keys**: ~60+  
**Total Indexes**: 100+  
**Database Engine**: InnoDB  
**Charset**: utf8mb4  
**Collation**: utf8mb4_unicode_ci
