# OptiConnect GIS - Complete API Reference
**Version**: 1.0.0
**Last Updated**: January 2025
**Total Endpoints**: 195+

---

## 📋 Table of Contents

### Quick Navigation
1. [Overview](#overview)
2. [API Base Information](#api-base-information)
3. [Complete API Endpoints List](#complete-api-endpoints-list)
4. [Authentication](#authentication)
5. [Detailed API Documentation](#detailed-api-documentation)

### API Categories
- [System Health](#1-system-health-2-endpoints)
- [Authentication APIs](#2-authentication-9-endpoints)
- [User Management APIs](#3-user-management-20-endpoints)
- [Region Management APIs](#4-region-management-8-endpoints)
- [Group Management APIs](#5-group-management-8-endpoints)
- [Bookmark APIs](#6-bookmark-management-4-endpoints)
- [Preferences APIs](#7-user-preferences-3-endpoints)
- [Search History APIs](#8-search-history-6-endpoints)
- [Data Hub APIs](#9-data-hub-importexport-8-endpoints)
- [Password Reset APIs](#10-password-reset-requests-6-endpoints)
- [Layer Management APIs](#11-layer-management-7-endpoints)
- [Feature APIs](#12-features-gis-7-endpoints)
- [Permission APIs](#13-permissions-3-endpoints)
- [Region Request APIs](#14-region-requests-5-endpoints)
- [Temporary Access APIs](#15-temporary-access-6-endpoints)
- [Audit Log APIs](#16-audit-logs-6-endpoints)
- [Report APIs](#17-reports-8-endpoints)
- [Search APIs](#18-search-8-endpoints)
- [Analytics APIs](#19-analytics-11-endpoints)
- [Map Preferences APIs](#20-user-map-preferences-3-endpoints)
- [Notification APIs](#21-notifications-6-endpoints)
- [Infrastructure APIs](#22-infrastructure-management-21-endpoints)
- [Distance Measurement APIs](#23-distance-measurements-5-endpoints)
- [Elevation Profile APIs](#24-elevation-profiles-11-endpoints)
- [Polygon Drawing APIs](#25-polygon-drawings-5-endpoints)
- [Circle Drawing APIs](#26-circle-drawings-5-endpoints)
- [Sector RF APIs](#27-sector-rf-6-endpoints)

---

## 🌐 Overview

**OptiConnect GIS Backend API** provides comprehensive RESTful endpoints for managing GIS data, user authentication, infrastructure tracking, and analytics.

### Technology Stack
- **Backend Framework**: Express.js 4.18.2
- **Database**: MySQL 8.0+
- **Authentication**: JWT (JSON Web Tokens)
- **Security**: Helmet, CORS, Rate Limiting
- **Validation**: Express Validator

### Key Features
✅ RESTful API architecture
✅ JWT-based authentication with 24-hour token expiration
✅ Role-based access control (Admin, Manager, Technician, User)
✅ Region-based geographic access control
✅ Comprehensive audit logging for all actions
✅ Request rate limiting (500 req/min)
✅ Input validation and sanitization
✅ Real-time notifications
✅ File import/export (KML, GeoJSON, Shapefile)
✅ Advanced analytics and reporting

---

## 🌍 API Base Information

### Base URLs
```
Development:  http://localhost:5001
Production:   https://api.opticonnect.com
API Prefix:   /api
```

### Required Headers

**All Requests:**
```http
Content-Type: application/json
Accept: application/json
```

**Protected Endpoints:**
```http
Authorization: Bearer <your_jwt_token>
```

### Example Request
```bash
curl -X GET http://localhost:5001/api/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 📊 Complete API Endpoints List

### Summary by Category

| # | Category | Base Path | Endpoints | Auth Required |
|---|----------|-----------|-----------|---------------|
| 1 | System Health | `/`, `/api/health` | 2 | No |
| 2 | Authentication | `/api/auth` | 9 | Mixed |
| 3 | User Management | `/api/users` | 20 | Yes |
| 4 | Region Management | `/api/regions` | 8 | Yes |
| 5 | Group Management | `/api/groups` | 8 | Yes |
| 6 | Bookmarks | `/api/bookmarks` | 4 | Yes |
| 7 | User Preferences | `/api/preferences` | 3 | Yes |
| 8 | Search History | `/api/search-history` | 6 | Yes |
| 9 | Data Hub | `/api/datahub` | 8 | Yes |
| 10 | Password Reset | `/api/password-reset-requests` | 6 | Mixed |
| 11 | Layer Management | `/api/layers` | 7 | Yes |
| 12 | Features (GIS) | `/api/features` | 7 | Yes |
| 13 | Permissions | `/api/permissions` | 3 | Yes |
| 14 | Region Requests | `/api/region-requests` | 5 | Yes |
| 15 | Temporary Access | `/api/temporary-access` | 6 | Yes |
| 16 | Audit Logs | `/api/audit` | 6 | Yes |
| 17 | Reports | `/api/reports` | 8 | Yes (Admin) |
| 18 | Search | `/api/search` | 8 | Yes |
| 19 | Analytics | `/api/analytics` | 11 | Yes |
| 20 | User Map Preferences | `/api/user-map-preferences` | 3 | Yes |
| 21 | Notifications | `/api/notifications` | 6 | Yes |
| 22 | Infrastructure | `/api/infrastructure` | 21 | Yes |
| 23 | Distance Measurements | `/api/measurements/distance` | 5 | Yes |
| 24 | Elevation Profiles | `/api/elevation` | 11 | Yes |
| 25 | Polygon Drawings | `/api/drawings/polygon` | 5 | Yes |
| 26 | Circle Drawings | `/api/drawings/circle` | 5 | Yes |
| 27 | Sector RF | `/api/rf/sectors` | 6 | Yes |
| **TOTAL** | **27 Categories** | - | **195+** | - |

---

## 🔐 Authentication

### JWT Token Structure
```json
{
  "id": 1,
  "email": "user@example.com",
  "role": "Admin",
  "iat": 1640000000,
  "exp": 1640086400
}
```

### Token Expiration
- **Default**: 24 hours
- **Refresh**: Not implemented (re-login required)

### User Roles
1. **Admin** - Full system access
2. **Manager** - Regional management access
3. **Technician** - Field data collection
4. **User** - Basic GIS tool access

---

## ⚠️ Error Handling

### Standard Error Response
```json
{
  "success": false,
  "error": "Error message",
  "details": "Additional details (optional)"
}
```

### HTTP Status Codes

| Code | Status | Description |
|------|--------|-------------|
| 200 | OK | Request successful |
| 201 | Created | Resource created |
| 400 | Bad Request | Invalid input |
| 401 | Unauthorized | Authentication required |
| 403 | Forbidden | Insufficient permissions |
| 404 | Not Found | Resource not found |
| 409 | Conflict | Duplicate resource |
| 422 | Unprocessable Entity | Validation errors |
| 429 | Too Many Requests | Rate limit exceeded |
| 500 | Internal Server Error | Server error |
| 503 | Service Unavailable | Server down |

---

## 🚦 Rate Limiting

**Default Limits:**
- General endpoints: 500 requests per minute per IP
- Login endpoint: Protected by rate limiter
- Skipped paths: Critical endpoints for initial page load

**Rate Limit Headers:**
```http
X-RateLimit-Limit: 500
X-RateLimit-Remaining: 495
X-RateLimit-Reset: 1640086400
```

**Exceeded Response:**
```json
{
  "success": false,
  "error": "Too many requests from this IP, please try again later."
}
```

---

# 📚 Detailed API Documentation

---

## 1. System Health (2 Endpoints)

### 1.1 Root Health Check
**Endpoint**: `GET /`
**Auth Required**: No
**Description**: Basic server status check

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "🚀 OptiConnectGIS Backend API is running!",
  "version": "1.0.0",
  "timestamp": "2025-01-29T12:00:00.000Z",
  "environment": "development"
}
```

---

### 1.2 API Health Check
**Endpoint**: `GET /api/health`
**Auth Required**: No
**Description**: Detailed health status with database connection

#### Success Response (200 OK)
```json
{
  "success": true,
  "status": "healthy",
  "server": {
    "name": "OptiConnectGIS Backend",
    "version": "1.0.0",
    "environment": "development",
    "uptime": 3600,
    "timestamp": "2025-01-29T12:00:00.000Z"
  },
  "database": {
    "status": "connected",
    "name": "opticonnectgis_db"
  }
}
```

#### Error Response (503 Service Unavailable)
```json
{
  "success": false,
  "status": "unhealthy",
  "error": "Database connection failed"
}
```

---

## 2. Authentication (9 Endpoints)

### 2.1 Login
**Endpoint**: `POST /api/auth/login`
**Auth Required**: No
**Rate Limited**: Yes

#### Request Body
```json
{
  "email": "john.doe@example.com",
  "password": "SecurePassword123!"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com",
    "role": "Admin",
    "department": "Engineering",
    "is_active": true,
    "email_verified": true,
    "last_login": "2025-01-29T12:00:00.000Z"
  }
}
```

#### Error Response (401 Unauthorized)
```json
{
  "success": false,
  "error": "Invalid credentials"
}
```

---

### 2.2 Register
**Endpoint**: `POST /api/auth/register`
**Auth Required**: No

#### Request Body
```json
{
  "name": "Jane Smith",
  "email": "jane.smith@example.com",
  "password": "SecurePassword123!",
  "phone": "+91-9876543210",
  "department": "Engineering"
}
```

#### Validation Rules
- `name`: Required, min 2 characters
- `email`: Required, valid email, unique
- `password`: Required, min 8 characters
- `phone`: Optional
- `department`: Optional

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "User registered successfully. Please verify your email.",
  "data": {
    "id": 42,
    "name": "Jane Smith",
    "email": "jane.smith@example.com",
    "role": "User",
    "email_verified": false,
    "created_at": "2025-01-29T12:00:00.000Z"
  }
}
```

---

### 2.3 Get Current User
**Endpoint**: `GET /api/auth/me`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com",
    "role": "Admin",
    "department": "Engineering",
    "is_active": true,
    "email_verified": true
  }
}
```

---

### 2.4 Change Password
**Endpoint**: `POST /api/auth/change-password`
**Auth Required**: Yes

#### Request Body
```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewSecurePassword123!"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Password changed successfully"
}
```

---

### 2.5 Logout
**Endpoint**: `POST /api/auth/logout`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### 2.6 Verify Token
**Endpoint**: `GET /api/auth/verify`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "valid": true,
  "user": {
    "id": 1,
    "email": "john.doe@example.com",
    "role": "Admin"
  }
}
```

---

### 2.7 Verify Email
**Endpoint**: `GET /api/auth/verify-email/:token`
**Auth Required**: No

#### URL Parameters
- `token`: Email verification token from email link

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Email verified successfully"
}
```

---

### 2.8 Resend Verification Email
**Endpoint**: `POST /api/auth/resend-verification`
**Auth Required**: No

#### Request Body
```json
{
  "email": "john.doe@example.com"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Verification email sent successfully"
}
```

---

### 2.9 Validate Session
**Endpoint**: `GET /api/auth/validate-session`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "valid": true,
  "session": {
    "user_id": 1,
    "expires_at": "2025-01-30T12:00:00.000Z"
  }
}
```

---

## 3. User Management (20 Endpoints)

### 3.1 Get All Users
**Endpoint**: `GET /api/users`
**Auth Required**: Yes
**Role Required**: Admin, Manager

#### Query Parameters
- `page`: Page number (default: 1)
- `limit`: Items per page (default: 50, max: 100)
- `search`: Search by name or email
- `role`: Filter by role
- `is_active`: Filter by status (true/false)

#### Request Example
```
GET /api/users?page=1&limit=20&role=Admin&search=john
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john.doe@example.com",
      "role": "Admin",
      "department": "Engineering",
      "phone": "+91-9876543210",
      "is_active": true,
      "email_verified": true,
      "last_login": "2025-01-29T10:30:00.000Z",
      "created_at": "2025-01-01T00:00:00.000Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_items": 95,
    "items_per_page": 20
  }
}
```

---

### 3.2 Get User by ID
**Endpoint**: `GET /api/users/:id`
**Auth Required**: Yes
**Role Required**: Admin, Manager, or Own Profile

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com",
    "role": "Admin",
    "department": "Engineering",
    "phone": "+91-9876543210",
    "is_active": true,
    "email_verified": true,
    "profile_picture": null,
    "last_login": "2025-01-29T10:30:00.000Z",
    "created_at": "2025-01-01T00:00:00.000Z",
    "updated_at": "2025-01-29T09:00:00.000Z"
  }
}
```

---

### 3.3 Create User
**Endpoint**: `POST /api/users`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "name": "New User",
  "email": "newuser@example.com",
  "password": "SecurePassword123!",
  "role": "Technician",
  "department": "Field Operations",
  "phone": "+91-9876543211"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "id": 43,
    "name": "New User",
    "email": "newuser@example.com",
    "role": "Technician",
    "is_active": true,
    "created_at": "2025-01-29T10:45:00.000Z"
  }
}
```

---

### 3.4 Update User
**Endpoint**: `PUT /api/users/:id`
**Auth Required**: Yes
**Role Required**: Admin, or Own Profile (limited)

#### Request Body
```json
{
  "name": "John Doe Updated",
  "phone": "+91-9876543999",
  "department": "Senior Engineering"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "User updated successfully"
}
```

---

### 3.5 Delete User
**Endpoint**: `DELETE /api/users/:id`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "User deleted successfully"
}
```

---

### 3.6 Bulk Delete Users
**Endpoint**: `DELETE /api/users/bulk-delete`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "user_ids": [5, 6, 7, 8]
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "4 users deleted successfully"
}
```

---

### 3.7 Bulk Update User Status
**Endpoint**: `PATCH /api/users/bulk-status`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "user_ids": [5, 6, 7],
  "is_active": false
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "3 users status updated successfully"
}
```

---

### 3.8 Bulk Assign Regions
**Endpoint**: `POST /api/users/bulk-assign-regions`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "user_ids": [5, 6, 7],
  "region_ids": [1, 2]
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Regions assigned to 3 users successfully"
}
```

---

### 3.9 Send Admin Message
**Endpoint**: `POST /api/users/admin/send-message`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "user_id": 5,
  "title": "Important Announcement",
  "message": "System maintenance scheduled for tomorrow"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Message sent successfully"
}
```

---

### 3.10 Activate User
**Endpoint**: `PATCH /api/users/:id/activate`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "User activated successfully"
}
```

---

### 3.11 Deactivate User
**Endpoint**: `PATCH /api/users/:id/deactivate`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "User deactivated successfully"
}
```

---

### 3.12 Reset User Password
**Endpoint**: `POST /api/users/:id/reset-password`
**Auth Required**: Yes
**Role Required**: Admin, Manager

#### Request Body
```json
{
  "new_password": "NewPassword123!"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Password reset successfully"
}
```

---

### 3.13 Manually Verify User Email
**Endpoint**: `PATCH /api/users/:userId/verify-email`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Email verified successfully"
}
```

---

### 3.14 Admin Resend Verification Email
**Endpoint**: `POST /api/users/:userId/resend-verification`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Verification email sent successfully"
}
```

---

### 3.15 Get User Regions
**Endpoint**: `GET /api/users/:id/regions`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "region_id": 1,
      "region_name": "Maharashtra",
      "region_code": "MH",
      "access_type": "permanent"
    }
  ]
}
```

---

### 3.16 Assign Region to User
**Endpoint**: `POST /api/users/:id/regions`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "region_id": 1,
  "access_type": "permanent"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Region assigned successfully"
}
```

---

### 3.17 Unassign Region from User
**Endpoint**: `DELETE /api/users/:id/regions/:regionId`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Region unassigned successfully"
}
```

---

### 3.18 Get User Session Stats
**Endpoint**: `GET /api/users/:id/session-stats`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "total_sessions": 145,
    "active_sessions": 1,
    "last_login": "2025-01-29T10:30:00.000Z",
    "average_session_duration": 3600
  }
}
```

---

### 3.19 Force Logout User
**Endpoint**: `POST /api/users/:id/force-logout`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "User logged out successfully"
}
```

---

### 3.20 Get User Recent Activity
**Endpoint**: `GET /api/users/:id/recent-activity`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1234,
      "action": "CREATE",
      "resource_type": "elevation_profile",
      "timestamp": "2025-01-29T12:30:00.000Z"
    }
  ]
}
```

---

## 4. Region Management (8 Endpoints)

### 4.1 Get All Regions
**Endpoint**: `GET /api/regions`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Maharashtra",
      "code": "MH",
      "parent_id": null,
      "level": "state",
      "is_active": true,
      "created_at": "2025-01-01T00:00:00.000Z"
    }
  ]
}
```

---

### 4.2 Get Region Hierarchy
**Endpoint**: `GET /api/regions/hierarchy`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Maharashtra",
      "children": [
        {
          "id": 10,
          "name": "Mumbai",
          "children": []
        }
      ]
    }
  ]
}
```

---

### 4.3 Get Region by ID
**Endpoint**: `GET /api/regions/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Maharashtra",
    "code": "MH",
    "parent_id": null,
    "level": "state",
    "boundary_data": null,
    "is_active": true
  }
}
```

---

### 4.4 Create Region
**Endpoint**: `POST /api/regions`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "name": "Gujarat",
  "code": "GJ",
  "parent_id": null,
  "level": "state"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Region created successfully",
  "data": {
    "id": 2,
    "name": "Gujarat",
    "code": "GJ"
  }
}
```

---

### 4.5 Update Region
**Endpoint**: `PUT /api/regions/:id`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "name": "Maharashtra Updated",
  "is_active": true
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Region updated successfully"
}
```

---

### 4.6 Delete Region
**Endpoint**: `DELETE /api/regions/:id`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Region deleted successfully"
}
```

---

### 4.7 Get Child Regions
**Endpoint**: `GET /api/regions/:id/children`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 10,
      "name": "Mumbai",
      "code": "MUM",
      "parent_id": 1
    }
  ]
}
```

---

### 4.8 Get Region Users
**Endpoint**: `GET /api/regions/:id/users`
**Auth Required**: Yes
**Role Required**: Admin, Manager

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "user_id": 1,
      "name": "John Doe",
      "email": "john.doe@example.com",
      "access_type": "permanent"
    }
  ]
}
```

---

## 5. Group Management (8 Endpoints)

### 5.1 Get All Groups
**Endpoint**: `GET /api/groups`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Mumbai Zone Team",
      "description": "Team responsible for Mumbai operations",
      "created_by": 1,
      "member_count": 15,
      "created_at": "2025-01-01T00:00:00.000Z"
    }
  ]
}
```

---

### 5.2 Get Group by ID
**Endpoint**: `GET /api/groups/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Mumbai Zone Team",
    "description": "Team responsible for Mumbai operations",
    "created_by": 1,
    "created_at": "2025-01-01T00:00:00.000Z"
  }
}
```

---

### 5.3 Create Group
**Endpoint**: `POST /api/groups`
**Auth Required**: Yes

#### Request Body
```json
{
  "name": "Pune Zone Team",
  "description": "Team responsible for Pune operations"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Group created successfully",
  "data": {
    "id": 2,
    "name": "Pune Zone Team"
  }
}
```

---

### 5.4 Update Group
**Endpoint**: `PUT /api/groups/:id`
**Auth Required**: Yes

#### Request Body
```json
{
  "name": "Mumbai Zone Team Updated",
  "description": "Updated description"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Group updated successfully"
}
```

---

### 5.5 Delete Group
**Endpoint**: `DELETE /api/groups/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Group deleted successfully"
}
```

---

### 5.6 Get Group Members
**Endpoint**: `GET /api/groups/:id/members`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "user_id": 5,
      "name": "Jane Smith",
      "email": "jane.smith@example.com",
      "role_in_group": "Member",
      "joined_at": "2025-01-15T00:00:00.000Z"
    }
  ]
}
```

---

### 5.7 Add Group Member
**Endpoint**: `POST /api/groups/:id/members`
**Auth Required**: Yes

#### Request Body
```json
{
  "user_id": 5,
  "role_in_group": "Member"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Member added successfully"
}
```

---

### 5.8 Remove Group Member
**Endpoint**: `DELETE /api/groups/:id/members/:userId`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Member removed successfully"
}
```

---

### 5.9 Update Member Role
**Endpoint**: `PATCH /api/groups/:id/members/:userId`
**Auth Required**: Yes

#### Request Body
```json
{
  "role_in_group": "Leader"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Member role updated successfully"
}
```

---

## 6. Bookmark Management (4 Endpoints)

### 6.1 Get All Bookmarks
**Endpoint**: `GET /api/bookmarks`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Important Location",
      "location": {
        "lat": 19.0760,
        "lng": 72.8777
      },
      "notes": "Tower site",
      "created_at": "2025-01-20T00:00:00.000Z"
    }
  ]
}
```

---

### 6.2 Create Bookmark
**Endpoint**: `POST /api/bookmarks`
**Auth Required**: Yes

#### Request Body
```json
{
  "name": "New Tower Site",
  "location": {
    "lat": 19.0760,
    "lng": 72.8777
  },
  "notes": "Potential tower location"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Bookmark created successfully",
  "data": {
    "id": 2,
    "name": "New Tower Site"
  }
}
```

---

### 6.3 Update Bookmark
**Endpoint**: `PUT /api/bookmarks/:id`
**Auth Required**: Yes

#### Request Body
```json
{
  "name": "Updated Bookmark Name",
  "notes": "Updated notes"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Bookmark updated successfully"
}
```

---

### 6.4 Delete Bookmark
**Endpoint**: `DELETE /api/bookmarks/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Bookmark deleted successfully"
}
```

---

## 7. User Preferences (3 Endpoints)

### 7.1 Get Preferences
**Endpoint**: `GET /api/preferences`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "theme": "dark",
    "language": "en",
    "notifications_enabled": true,
    "email_notifications": false
  }
}
```

---

### 7.2 Update Preferences
**Endpoint**: `PUT /api/preferences`
**Auth Required**: Yes

#### Request Body
```json
{
  "theme": "light",
  "language": "en",
  "notifications_enabled": true
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Preferences updated successfully"
}
```

---

### 7.3 Reset Preferences
**Endpoint**: `DELETE /api/preferences`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Preferences reset to default"
}
```

---

## 8. Search History (6 Endpoints)

### 8.1 Get Search History
**Endpoint**: `GET /api/search-history`
**Auth Required**: Yes

#### Query Parameters
- `limit`: Number of results (default: 50)
- `offset`: Pagination offset (default: 0)

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "query": "tower sites mumbai",
      "search_type": "global",
      "results_count": 15,
      "searched_at": "2025-01-29T10:00:00.000Z"
    }
  ]
}
```

---

### 8.2 Get Recent Searches
**Endpoint**: `GET /api/search-history/recent`
**Auth Required**: Yes

#### Query Parameters
- `limit`: Number of results (default: 10)

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    "tower sites mumbai",
    "elevation profile",
    "infrastructure map"
  ]
}
```

---

### 8.3 Get Search Stats
**Endpoint**: `GET /api/search-history/stats`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "total_searches": 150,
    "unique_queries": 89,
    "most_searched": "tower sites"
  }
}
```

---

### 8.4 Add Search to History
**Endpoint**: `POST /api/search-history`
**Auth Required**: Yes

#### Request Body
```json
{
  "query": "new search query",
  "search_type": "global",
  "results_count": 25
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Search saved to history"
}
```

---

### 8.5 Clear Search History
**Endpoint**: `DELETE /api/search-history`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Search history cleared"
}
```

---

### 8.6 Delete Specific Search
**Endpoint**: `DELETE /api/search-history/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Search deleted from history"
}
```

---

## 9. Data Hub (Import/Export) (8 Endpoints)

### 9.1 Get All Data
**Endpoint**: `GET /api/datahub/all`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "measurements": 150,
    "profiles": 75,
    "drawings": 200,
    "infrastructure": 89
  }
}
```

---

### 9.2 Import Data
**Endpoint**: `POST /api/datahub/import`
**Auth Required**: Yes

#### Request Body (Multipart Form Data)
```
file: <KML/GeoJSON/Shapefile>
type: "kml" | "geojson" | "shapefile"
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Data imported successfully",
  "data": {
    "imported_count": 45,
    "failed_count": 0
  }
}
```

---

### 9.3 Get Import History
**Endpoint**: `GET /api/datahub/imports`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "filename": "tower_locations.kml",
      "imported_count": 45,
      "imported_at": "2025-01-25T14:00:00.000Z"
    }
  ]
}
```

---

### 9.4 Export Data
**Endpoint**: `POST /api/datahub/export`
**Auth Required**: Yes

#### Request Body
```json
{
  "type": "measurements" | "profiles" | "infrastructure",
  "format": "kml" | "geojson" | "csv",
  "filters": {
    "date_from": "2025-01-01",
    "date_to": "2025-01-31"
  }
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Export queued successfully",
  "data": {
    "export_id": 123,
    "status": "processing"
  }
}
```

---

### 9.5 Get Export History
**Endpoint**: `GET /api/datahub/exports`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 123,
      "type": "measurements",
      "format": "csv",
      "status": "completed",
      "created_at": "2025-01-29T12:00:00.000Z"
    }
  ]
}
```

---

### 9.6 Download Export
**Endpoint**: `GET /api/datahub/exports/:id/download`
**Auth Required**: Yes

#### Success Response (200 OK)
Returns file download

---

### 9.7 Delete Single Data
**Endpoint**: `DELETE /api/datahub/delete/:type/:id`
**Auth Required**: Yes

#### URL Parameters
- `type`: Data type (measurement, profile, infrastructure, etc.)
- `id`: Item ID

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Data deleted successfully"
}
```

---

### 9.8 Delete Bulk Data
**Endpoint**: `DELETE /api/datahub/delete-bulk/:type`
**Auth Required**: Yes

#### Request Body
```json
{
  "ids": [1, 2, 3, 4, 5]
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "5 items deleted successfully"
}
```

---

## 10. Password Reset Requests (6 Endpoints)

### 10.1 Submit Password Reset Request
**Endpoint**: `POST /api/password-reset-requests`
**Auth Required**: No

#### Request Body
```json
{
  "email": "john.doe@example.com",
  "reason": "Forgot password"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Password reset request submitted. Admin will review shortly."
}
```

---

### 10.2 Get All Reset Requests (Admin)
**Endpoint**: `GET /api/password-reset-requests`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "user_email": "john.doe@example.com",
      "reason": "Forgot password",
      "status": "pending",
      "requested_at": "2025-01-29T10:00:00.000Z"
    }
  ]
}
```

---

### 10.3 Get Reset Request by ID
**Endpoint**: `GET /api/password-reset-requests/:id`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "user_email": "john.doe@example.com",
    "reason": "Forgot password",
    "status": "pending"
  }
}
```

---

### 10.4 Approve Reset Request
**Endpoint**: `POST /api/password-reset-requests/:id/approve`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "new_password": "NewSecurePassword123!"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Password reset request approved and password updated"
}
```

---

### 10.5 Reject Reset Request
**Endpoint**: `POST /api/password-reset-requests/:id/reject`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "reason": "Invalid request"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Password reset request rejected"
}
```

---

### 10.6 Delete Reset Request
**Endpoint**: `DELETE /api/password-reset-requests/:id`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Password reset request deleted"
}
```

---

## 11. Layer Management (7 Endpoints)

### 11.1 Get All Layers
**Endpoint**: `GET /api/layers`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Tower Sites",
      "type": "infrastructure",
      "is_visible": true,
      "created_at": "2025-01-15T00:00:00.000Z"
    }
  ]
}
```

---

### 11.2 Get Layer by ID
**Endpoint**: `GET /api/layers/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Tower Sites",
    "type": "infrastructure",
    "is_visible": true,
    "style": {
      "color": "#FF5733",
      "opacity": 0.8
    }
  }
}
```

---

### 11.3 Create Layer
**Endpoint**: `POST /api/layers`
**Auth Required**: Yes

#### Request Body
```json
{
  "name": "Fiber Routes",
  "type": "line",
  "style": {
    "color": "#3357FF",
    "width": 3
  }
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Layer created successfully",
  "data": {
    "id": 2,
    "name": "Fiber Routes"
  }
}
```

---

### 11.4 Update Layer
**Endpoint**: `PUT /api/layers/:id`
**Auth Required**: Yes

#### Request Body
```json
{
  "name": "Updated Layer Name",
  "is_visible": false
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Layer updated successfully"
}
```

---

### 11.5 Delete Layer
**Endpoint**: `DELETE /api/layers/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Layer deleted successfully"
}
```

---

### 11.6 Toggle Layer Visibility
**Endpoint**: `PATCH /api/layers/:id/visibility`
**Auth Required**: Yes

#### Request Body
```json
{
  "is_visible": true
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Layer visibility updated"
}
```

---

### 11.7 Share Layer
**Endpoint**: `POST /api/layers/:id/share`
**Auth Required**: Yes

#### Request Body
```json
{
  "user_ids": [5, 6, 7],
  "permission": "view" | "edit"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Layer shared with 3 users"
}
```

---

## 12. Features (GIS) (7 Endpoints)

### 12.1 Get All Features
**Endpoint**: `GET /api/features`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Central Tower",
      "type": "Point",
      "location": {
        "lat": 19.0760,
        "lng": 72.8777
      },
      "properties": {
        "height": 45,
        "status": "Active"
      }
    }
  ]
}
```

---

### 12.2 Get Nearby Features
**Endpoint**: `GET /api/features/nearby`
**Auth Required**: Yes

#### Query Parameters
- `lat`: Latitude
- `lng`: Longitude
- `radius`: Radius in meters (default: 1000)

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Central Tower",
      "distance": 450
    }
  ]
}
```

---

### 12.3 Get Features by Region
**Endpoint**: `GET /api/features/region/:regionId`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Central Tower",
      "region_id": 1
    }
  ]
}
```

---

### 12.4 Get Feature by ID
**Endpoint**: `GET /api/features/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Central Tower",
    "type": "Point",
    "location": {
      "lat": 19.0760,
      "lng": 72.8777
    }
  }
}
```

---

### 12.5 Create Feature
**Endpoint**: `POST /api/features`
**Auth Required**: Yes

#### Request Body
```json
{
  "name": "New Tower Site",
  "type": "Point",
  "location": {
    "lat": 19.0760,
    "lng": 72.8777
  },
  "properties": {
    "height": 50,
    "status": "Planned"
  }
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Feature created successfully",
  "data": {
    "id": 2,
    "name": "New Tower Site"
  }
}
```

---

### 12.6 Update Feature
**Endpoint**: `PUT /api/features/:id`
**Auth Required**: Yes

#### Request Body
```json
{
  "name": "Updated Tower Site",
  "properties": {
    "status": "Active"
  }
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Feature updated successfully"
}
```

---

### 12.7 Delete Feature
**Endpoint**: `DELETE /api/features/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Feature deleted successfully"
}
```

---

## 13. Permissions (3 Endpoints)

### 13.1 Get All Permissions
**Endpoint**: `GET /api/permissions`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "create_user",
      "description": "Can create new users",
      "resource": "users"
    }
  ]
}
```

---

### 13.2 Get Permission by ID
**Endpoint**: `GET /api/permissions/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "create_user",
    "description": "Can create new users"
  }
}
```

---

### 13.3 Create Permission
**Endpoint**: `POST /api/permissions`
**Auth Required**: Yes

#### Request Body
```json
{
  "name": "delete_infrastructure",
  "description": "Can delete infrastructure items",
  "resource": "infrastructure"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Permission created successfully"
}
```

---

## 14. Region Requests (5 Endpoints)

### 14.1 Get All Region Requests
**Endpoint**: `GET /api/region-requests`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "user_id": 5,
      "user_name": "Jane Smith",
      "region_id": 2,
      "region_name": "Gujarat",
      "reason": "Project assignment",
      "status": "pending",
      "requested_at": "2025-01-28T10:00:00.000Z"
    }
  ]
}
```

---

### 14.2 Create Region Request
**Endpoint**: `POST /api/region-requests`
**Auth Required**: Yes

#### Request Body
```json
{
  "region_id": 2,
  "reason": "Need access for new project in Ahmedabad"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Region request submitted successfully"
}
```

---

### 14.3 Approve Region Request
**Endpoint**: `PATCH /api/region-requests/:id/approve`
**Auth Required**: Yes

#### Request Body
```json
{
  "access_type": "temporary",
  "expires_at": "2025-03-31T00:00:00.000Z"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Region request approved"
}
```

---

### 14.4 Reject Region Request
**Endpoint**: `PATCH /api/region-requests/:id/reject`
**Auth Required**: Yes

#### Request Body
```json
{
  "reason": "Insufficient justification"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Region request rejected"
}
```

---

### 14.5 Delete Region Request
**Endpoint**: `DELETE /api/region-requests/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Region request deleted"
}
```

---

## 15. Temporary Access (6 Endpoints)

### 15.1 Get My Temporary Access
**Endpoint**: `GET /api/temporary-access/my-access`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "region_id": 2,
      "region_name": "Gujarat",
      "granted_at": "2025-01-01T00:00:00.000Z",
      "expires_at": "2025-03-31T00:00:00.000Z",
      "days_remaining": 61
    }
  ]
}
```

---

### 15.2 Get Current Valid Regions
**Endpoint**: `GET /api/temporary-access/current-regions`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "region_id": 1,
      "region_name": "Maharashtra",
      "access_type": "permanent"
    },
    {
      "region_id": 2,
      "region_name": "Gujarat",
      "access_type": "temporary",
      "expires_at": "2025-03-31T00:00:00.000Z"
    }
  ]
}
```

---

### 15.3 Get All Temporary Access (Admin)
**Endpoint**: `GET /api/temporary-access`
**Auth Required**: Yes
**Role Required**: Admin, Manager

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "user_id": 5,
      "user_name": "Jane Smith",
      "region_id": 2,
      "region_name": "Gujarat",
      "expires_at": "2025-03-31T00:00:00.000Z",
      "days_remaining": 61
    }
  ]
}
```

---

### 15.4 Grant Temporary Access
**Endpoint**: `POST /api/temporary-access`
**Auth Required**: Yes
**Role Required**: Admin

#### Request Body
```json
{
  "user_id": 5,
  "region_id": 2,
  "expires_at": "2025-06-30T00:00:00.000Z",
  "reason": "Q2 project assignment"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Temporary access granted successfully"
}
```

---

### 15.5 Revoke Temporary Access
**Endpoint**: `DELETE /api/temporary-access/:id`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Temporary access revoked"
}
```

---

### 15.6 Cleanup Expired Access
**Endpoint**: `POST /api/temporary-access/cleanup`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Expired access cleaned up",
  "data": {
    "removed_count": 5
  }
}
```

---

## 16. Audit Logs (6 Endpoints)

### 16.1 Get Audit Logs
**Endpoint**: `GET /api/audit/logs`
**Auth Required**: Yes

#### Query Parameters
- `page`: Page number
- `limit`: Items per page
- `user_id`: Filter by user
- `action`: Filter by action (CREATE, UPDATE, DELETE, etc.)
- `resource_type`: Filter by resource

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1234,
      "user_id": 1,
      "user_name": "John Doe",
      "action": "CREATE",
      "resource_type": "elevation_profile",
      "resource_id": 75,
      "ip_address": "192.168.1.100",
      "timestamp": "2025-01-29T12:30:00.000Z"
    }
  ]
}
```

---

### 16.2 Create Audit Log
**Endpoint**: `POST /api/audit/logs`
**Auth Required**: Yes

#### Request Body
```json
{
  "action": "CREATE",
  "resource_type": "user",
  "resource_id": 42,
  "details": "Created new user"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Audit log created"
}
```

---

### 16.3 Get Audit Log by ID
**Endpoint**: `GET /api/audit/logs/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1234,
    "user_id": 1,
    "action": "CREATE",
    "resource_type": "elevation_profile",
    "details": "Created Mumbai to Pune profile"
  }
}
```

---

### 16.4 Get User Activity
**Endpoint**: `GET /api/audit/user/:userId`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1234,
      "action": "CREATE",
      "resource_type": "elevation_profile",
      "timestamp": "2025-01-29T12:30:00.000Z"
    }
  ]
}
```

---

### 16.5 Delete Audit Log
**Endpoint**: `DELETE /api/audit/logs/:id`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Audit log deleted"
}
```

---

### 16.6 Clear All Audit Logs
**Endpoint**: `DELETE /api/audit/logs`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "All audit logs cleared"
}
```

---

## 17. Reports (8 Endpoints)

**All report endpoints support multiple formats:**
- JSON (default)
- CSV (`?format=csv`)
- XLSX (`?format=xlsx`)

### 17.1 Region Usage Report
**Endpoint**: `GET /api/reports/region-usage`
**Auth Required**: Yes
**Role Required**: Admin

#### Query Parameters
- `start_date`: Start date (YYYY-MM-DD)
- `end_date`: End date (YYYY-MM-DD)
- `format`: json | csv | xlsx

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "region_name": "Maharashtra",
      "total_users": 45,
      "active_users": 32,
      "total_measurements": 1234
    }
  ]
}
```

---

### 17.2 User Activity Report
**Endpoint**: `GET /api/reports/user-activity`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "user_name": "John Doe",
      "total_sessions": 89,
      "total_actions": 456,
      "last_login": "2025-01-29T10:00:00.000Z"
    }
  ]
}
```

---

### 17.3 Access Denials Report
**Endpoint**: `GET /api/reports/access-denials`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "user_name": "Jane Smith",
      "region_name": "Gujarat",
      "denied_count": 5,
      "last_denial": "2025-01-28T15:00:00.000Z"
    }
  ]
}
```

---

### 17.4 Audit Logs Report
**Endpoint**: `GET /api/reports/audit-logs`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "action": "CREATE",
      "count": 156,
      "resource_type": "elevation_profile"
    }
  ]
}
```

---

### 17.5 Temporary Access Report
**Endpoint**: `GET /api/reports/temporary-access`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "user_name": "Jane Smith",
      "region_name": "Gujarat",
      "expires_at": "2025-03-31T00:00:00.000Z",
      "days_remaining": 61
    }
  ]
}
```

---

### 17.6 Region Requests Report
**Endpoint**: `GET /api/reports/region-requests`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "pending": 5,
    "approved": 45,
    "rejected": 3
  }
}
```

---

### 17.7 Zone Assignments Report
**Endpoint**: `GET /api/reports/zone-assignments`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "region_name": "Maharashtra",
      "assigned_users": 45,
      "permanent": 40,
      "temporary": 5
    }
  ]
}
```

---

### 17.8 Comprehensive Report
**Endpoint**: `GET /api/reports/comprehensive`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "users": {
      "total": 150,
      "active": 98,
      "inactive": 52
    },
    "regions": {
      "total": 25,
      "active": 20
    },
    "data": {
      "measurements": 1500,
      "profiles": 750,
      "infrastructure": 234
    }
  }
}
```

---

## 18. Search (8 Endpoints)

### 18.1 Global Search
**Endpoint**: `GET /api/search/global`
**Auth Required**: Yes

#### Query Parameters
- `q`: Search query
- `limit`: Results limit (default: 50)

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": 1,
        "name": "John Doe",
        "type": "user"
      }
    ],
    "regions": [
      {
        "id": 1,
        "name": "Maharashtra",
        "type": "region"
      }
    ],
    "infrastructure": [
      {
        "id": 1,
        "name": "Central Tower",
        "type": "infrastructure"
      }
    ]
  }
}
```

---

### 18.2 Search Users
**Endpoint**: `GET /api/search/users`
**Auth Required**: Yes

#### Query Parameters
- `q`: Search query
- `role`: Filter by role
- `limit`: Results limit

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john.doe@example.com",
      "role": "Admin"
    }
  ]
}
```

---

### 18.3 Search Regions
**Endpoint**: `GET /api/search/regions`
**Auth Required**: Yes

#### Query Parameters
- `q`: Search query
- `level`: Filter by level (state, city, etc.)

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Maharashtra",
      "code": "MH"
    }
  ]
}
```

---

### 18.4 Search Features
**Endpoint**: `GET /api/search/features`
**Auth Required**: Yes

#### Query Parameters
- `q`: Search query
- `type`: Filter by feature type

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Central Tower",
      "type": "Point"
    }
  ]
}
```

---

### 18.5 Search Saved Data
**Endpoint**: `GET /api/search/saved-data`
**Auth Required**: Yes

#### Query Parameters
- `q`: Search query
- `type`: Filter by data type (measurement, profile, etc.)

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Mumbai to Pune Route",
      "type": "measurement"
    }
  ]
}
```

---

### 18.6 Get Users List
**Endpoint**: `GET /api/search/users-list`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john.doe@example.com"
    }
  ]
}
```

---

### 18.7 Get Search History
**Endpoint**: `GET /api/search/history`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    "tower sites mumbai",
    "elevation profile",
    "infrastructure map"
  ]
}
```

---

### 18.8 Delete Search History Item
**Endpoint**: `DELETE /api/search/history/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Search history item deleted"
}
```

---

## 19. Analytics (11 Endpoints)

### 19.1 Get Dashboard Analytics
**Endpoint**: `GET /api/analytics/dashboard`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "users": {
      "total": 150,
      "active": 98,
      "new_this_month": 12
    },
    "data": {
      "measurements": 1500,
      "profiles": 750,
      "infrastructure": 234
    },
    "activity": {
      "today": 45,
      "this_week": 234,
      "this_month": 987
    }
  }
}
```

---

### 19.2 Get User Analytics
**Endpoint**: `GET /api/analytics/users`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "total_users": 150,
    "by_role": {
      "Admin": 5,
      "Manager": 15,
      "Technician": 45,
      "User": 85
    },
    "active_sessions": 32
  }
}
```

---

### 19.3 Get Region Analytics
**Endpoint**: `GET /api/analytics/regions`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "region_name": "Maharashtra",
      "user_count": 45,
      "data_count": 1234
    }
  ]
}
```

---

### 19.4 Get Feature Analytics
**Endpoint**: `GET /api/analytics/features`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "total_features": 567,
    "by_type": {
      "Point": 234,
      "LineString": 123,
      "Polygon": 210
    }
  }
}
```

---

### 19.5 Track Event
**Endpoint**: `POST /api/analytics/track`
**Auth Required**: Yes

#### Request Body
```json
{
  "event_type": "tool_usage",
  "event_name": "elevation_profile_created",
  "metadata": {
    "duration": 45000,
    "samples": 100
  }
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Event tracked successfully"
}
```

---

### 19.6 Get Performance Metrics
**Endpoint**: `GET /api/analytics/performance`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "average_response_time": 150,
    "requests_per_minute": 45,
    "error_rate": 0.02
  }
}
```

---

### 19.7 Get Usage Trends
**Endpoint**: `GET /api/analytics/usage-trends`
**Auth Required**: Yes

#### Query Parameters
- `period`: day | week | month | year

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "date": "2025-01-29",
      "users": 45,
      "actions": 234
    }
  ]
}
```

---

### 19.8 Get System Health
**Endpoint**: `GET /api/analytics/system-health`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "uptime": 3600000,
    "memory_usage": 45.5,
    "cpu_usage": 23.2
  }
}
```

---

### 19.9 Get Recent Activity
**Endpoint**: `GET /api/analytics/recent-activity`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "user_name": "John Doe",
      "action": "CREATE",
      "resource": "elevation_profile",
      "timestamp": "2025-01-29T12:30:00.000Z"
    }
  ]
}
```

---

### 19.10 Get Infrastructure Stats
**Endpoint**: `GET /api/analytics/infrastructure-stats`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "total": 234,
    "by_type": {
      "Cell Tower": 123,
      "Data Center": 45,
      "Fiber Node": 66
    },
    "by_status": {
      "Active": 200,
      "Maintenance": 20,
      "Inactive": 14
    }
  }
}
```

---

### 19.11 Get User Stats
**Endpoint**: `GET /api/analytics/user-stats`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "total_users": 150,
    "active_today": 45,
    "active_this_week": 98,
    "new_this_month": 12
  }
}
```

---

### 19.12 Get System Overview
**Endpoint**: `GET /api/analytics/system-overview`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "users": 150,
    "regions": 25,
    "infrastructure": 234,
    "measurements": 1500,
    "profiles": 750,
    "total_data_points": 15678
  }
}
```

---

## 20. User Map Preferences (3 Endpoints)

### 20.1 Get User Map Preferences
**Endpoint**: `GET /api/user-map-preferences`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "default_zoom": 10,
    "default_center": {
      "lat": 19.0760,
      "lng": 72.8777
    },
    "map_type": "roadmap",
    "show_traffic": false,
    "show_labels": true
  }
}
```

---

### 20.2 Save User Map Preferences
**Endpoint**: `POST /api/user-map-preferences`
**Auth Required**: Yes

#### Request Body
```json
{
  "default_zoom": 12,
  "default_center": {
    "lat": 19.0760,
    "lng": 72.8777
  },
  "map_type": "satellite",
  "show_traffic": true
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Map preferences saved successfully"
}
```

---

### 20.3 Reset User Map Preferences
**Endpoint**: `DELETE /api/user-map-preferences`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Map preferences reset to default"
}
```

---

## 21. Notifications (6 Endpoints)

### 21.1 Get My Notifications
**Endpoint**: `GET /api/notifications`
**Auth Required**: Yes

#### Query Parameters
- `page`: Page number
- `limit`: Items per page
- `is_read`: Filter by read status

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "title": "Region Access Granted",
      "message": "You have been granted access to Maharashtra region",
      "type": "info",
      "is_read": false,
      "created_at": "2025-01-29T10:00:00.000Z"
    }
  ]
}
```

---

### 21.2 Get Unread Count
**Endpoint**: `GET /api/notifications/unread-count`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "unread_count": 7
  }
}
```

---

### 21.3 Mark All as Read
**Endpoint**: `PATCH /api/notifications/read-all`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "All notifications marked as read"
}
```

---

### 21.4 Clear All Read Notifications
**Endpoint**: `DELETE /api/notifications/clear-all`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "All read notifications cleared"
}
```

---

### 21.5 Mark Notification as Read
**Endpoint**: `PATCH /api/notifications/:id/read`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Notification marked as read"
}
```

---

### 21.6 Delete Notification
**Endpoint**: `DELETE /api/notifications/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Notification deleted"
}
```

---

## 22. Infrastructure Management (21 Endpoints)

### 22.1 Get All Infrastructure
**Endpoint**: `GET /api/infrastructure`
**Auth Required**: Yes

#### Query Parameters
- `page`: Page number
- `limit`: Items per page
- `type`: Filter by type
- `status`: Filter by status
- `region_id`: Filter by region
- `search`: Search by name

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Mumbai Tower 101",
      "type": "Cell Tower",
      "location": {
        "lat": 19.0760,
        "lng": 72.8777
      },
      "status": "Active",
      "created_at": "2025-01-15T00:00:00.000Z"
    }
  ],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_items": 234
  }
}
```

---

### 22.2 Get Infrastructure Statistics
**Endpoint**: `GET /api/infrastructure/stats`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "total": 234,
    "by_type": {
      "Cell Tower": 123,
      "Data Center": 45
    },
    "by_status": {
      "Active": 200,
      "Inactive": 34
    }
  }
}
```

---

### 22.3 Get Infrastructure Categories
**Endpoint**: `GET /api/infrastructure/categories`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    "Cell Tower",
    "Data Center",
    "Fiber Node",
    "Distribution Point",
    "Substation"
  ]
}
```

---

### 22.4 Get Map View Infrastructure
**Endpoint**: `GET /api/infrastructure/map-view`
**Auth Required**: Yes

#### Query Parameters
- `bounds`: Map bounds (ne_lat, ne_lng, sw_lat, sw_lng)
- `zoom`: Current zoom level

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "name": "Mumbai Tower 101",
      "location": {
        "lat": 19.0760,
        "lng": 72.8777
      },
      "type": "Cell Tower"
    }
  ]
}
```

---

### 22.5 Get Infrastructure Clusters
**Endpoint**: `GET /api/infrastructure/clusters`
**Auth Required**: Yes

#### Query Parameters
- `bounds`: Map bounds
- `zoom`: Zoom level for clustering

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "location": {
        "lat": 19.0760,
        "lng": 72.8777
      },
      "count": 15,
      "items": [1, 2, 3, 4, 5]
    }
  ]
}
```

---

### 22.6 Get Infrastructure Audit Logs
**Endpoint**: `GET /api/infrastructure/audit`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "infrastructure_id": 1,
      "action": "CREATE",
      "user_name": "John Doe",
      "timestamp": "2025-01-15T10:00:00.000Z"
    }
  ]
}
```

---

### 22.7 Get Infrastructure Audit Stats
**Endpoint**: `GET /api/infrastructure/audit/stats`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "total_actions": 567,
    "by_action": {
      "CREATE": 234,
      "UPDATE": 201,
      "DELETE": 132
    }
  }
}
```

---

### 22.8 Export Audit Logs
**Endpoint**: `GET /api/infrastructure/audit/export`
**Auth Required**: Yes
**Role Required**: Admin

#### Query Parameters
- `format`: csv | xlsx

#### Success Response (200 OK)
Returns file download

---

### 22.9 Get Audit Actions
**Endpoint**: `GET /api/infrastructure/audit/actions`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": ["CREATE", "UPDATE", "DELETE", "STATUS_CHANGE"]
}
```

---

### 22.10 Get Infrastructure Audit by ID
**Endpoint**: `GET /api/infrastructure/audit/:id`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "infrastructure_id": 1,
    "action": "CREATE",
    "details": "Created Mumbai Tower 101"
  }
}
```

---

### 22.11 Delete Infrastructure Audit Log
**Endpoint**: `DELETE /api/infrastructure/audit/:id`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Audit log deleted"
}
```

---

### 22.12 Clear Infrastructure Audit Logs
**Endpoint**: `DELETE /api/infrastructure/audit`
**Auth Required**: Yes
**Role Required**: Admin

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "All audit logs cleared"
}
```

---

### 22.13 Import KML
**Endpoint**: `POST /api/infrastructure/import/kml`
**Auth Required**: Yes
**Role Required**: Admin, Manager

#### Request Body (Multipart Form Data)
```
file: <KML file>
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "KML imported successfully",
  "data": {
    "session_id": "abc123",
    "items_count": 45
  }
}
```

---

### 22.14 Get Import Preview
**Endpoint**: `GET /api/infrastructure/import/:sessionId/preview`
**Auth Required**: Yes
**Role Required**: Admin, Manager

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "session_id": "abc123",
    "items": [
      {
        "name": "Tower 101",
        "location": {
          "lat": 19.0760,
          "lng": 72.8777
        },
        "type": "Cell Tower"
      }
    ]
  }
}
```

---

### 22.15 Save Imported Items
**Endpoint**: `POST /api/infrastructure/import/:sessionId/save`
**Auth Required**: Yes
**Role Required**: Admin, Manager

#### Request Body
```json
{
  "items": [1, 2, 3, 4, 5]
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "5 items imported successfully"
}
```

---

### 22.16 Delete Import Session
**Endpoint**: `DELETE /api/infrastructure/import/:sessionId`
**Auth Required**: Yes
**Role Required**: Admin, Manager

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Import session deleted"
}
```

---

### 22.17 Get Infrastructure by ID
**Endpoint**: `GET /api/infrastructure/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "name": "Mumbai Tower 101",
    "type": "Cell Tower",
    "location": {
      "lat": 19.0760,
      "lng": 72.8777
    },
    "address": "123 Main Street, Mumbai",
    "status": "Active",
    "specifications": {
      "height": 45,
      "capacity": 1000
    }
  }
}
```

---

### 22.18 Get Infrastructure Item Audit History
**Endpoint**: `GET /api/infrastructure/:id/audit`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "action": "CREATE",
      "user_name": "John Doe",
      "timestamp": "2025-01-15T10:00:00.000Z"
    }
  ]
}
```

---

### 22.19 Create Infrastructure
**Endpoint**: `POST /api/infrastructure`
**Auth Required**: Yes

#### Request Body
```json
{
  "name": "New Tower Site",
  "type": "Cell Tower",
  "location": {
    "lat": 19.0760,
    "lng": 72.8777
  },
  "address": "123 Main Street, Mumbai",
  "status": "Active",
  "specifications": {
    "height": 50,
    "capacity": 1500
  }
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Infrastructure created successfully",
  "data": {
    "id": 2,
    "name": "New Tower Site"
  }
}
```

---

### 22.20 Update Infrastructure
**Endpoint**: `PUT /api/infrastructure/:id`
**Auth Required**: Yes

#### Request Body
```json
{
  "status": "Maintenance",
  "notes": "Scheduled maintenance"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Infrastructure updated successfully"
}
```

---

### 22.21 Delete Infrastructure
**Endpoint**: `DELETE /api/infrastructure/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Infrastructure deleted successfully"
}
```

---

## 23. Distance Measurements (5 Endpoints)

### 23.1 Get All Measurements
**Endpoint**: `GET /api/measurements/distance`
**Auth Required**: Yes

#### Query Parameters
- `page`: Page number
- `limit`: Items per page
- `user_id`: Filter by user
- `region_id`: Filter by region

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "measurement_name": "Mumbai to Pune Route",
      "waypoints": [
        {"lat": 19.0760, "lng": 72.8777},
        {"lat": 18.5204, "lng": 73.8567}
      ],
      "total_distance": 148500.75,
      "unit": "meters",
      "created_at": "2025-01-20T00:00:00.000Z"
    }
  ]
}
```

---

### 23.2 Get Measurement by ID
**Endpoint**: `GET /api/measurements/distance/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "measurement_name": "Mumbai to Pune Route",
    "waypoints": [...],
    "total_distance": 148500.75,
    "unit": "meters",
    "notes": "Highway route"
  }
}
```

---

### 23.3 Create Measurement
**Endpoint**: `POST /api/measurements/distance`
**Auth Required**: Yes

#### Request Body
```json
{
  "measurement_name": "New Route Measurement",
  "waypoints": [
    {"lat": 19.0760, "lng": 72.8777},
    {"lat": 18.5204, "lng": 73.8567}
  ],
  "total_distance": 148500.75,
  "unit": "meters",
  "notes": "Route measurement"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Measurement created successfully",
  "data": {
    "id": 2,
    "measurement_name": "New Route Measurement"
  }
}
```

---

### 23.4 Update Measurement
**Endpoint**: `PUT /api/measurements/distance/:id`
**Auth Required**: Yes

#### Request Body
```json
{
  "measurement_name": "Updated Route Name",
  "notes": "Updated notes"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Measurement updated successfully"
}
```

---

### 23.5 Delete Measurement
**Endpoint**: `DELETE /api/measurements/distance/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Measurement deleted successfully"
}
```

---

## 24. Elevation Profiles (11 Endpoints)

### 24.1 Get All Profiles
**Endpoint**: `GET /api/elevation`
**Auth Required**: Yes

#### Query Parameters
- `page`: Page number
- `limit`: Items per page
- `user_id`: Filter by user
- `region_id`: Filter by region

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "profile_name": "Mumbai to Pune Trail",
      "start_point": {"lat": 19.0760, "lng": 72.8777},
      "end_point": {"lat": 18.5204, "lng": 73.8567},
      "total_distance": 148500.75,
      "max_elevation": 680.5,
      "min_elevation": 14.3,
      "created_at": "2025-01-25T00:00:00.000Z"
    }
  ]
}
```

---

### 24.2 Get Profile by ID
**Endpoint**: `GET /api/elevation/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "profile_name": "Mumbai to Pune Trail",
    "start_point": {"lat": 19.0760, "lng": 72.8777},
    "end_point": {"lat": 18.5204, "lng": 73.8567},
    "elevation_data": [
      {"lat": 19.0760, "lng": 72.8777, "elevation": 14.3, "distance": 0},
      {"lat": 18.5204, "lng": 73.8567, "elevation": 560.2, "distance": 148500}
    ],
    "total_distance": 148500.75,
    "max_elevation": 680.5,
    "min_elevation": 14.3,
    "elevation_gain": 666.2,
    "elevation_loss": 120.0
  }
}
```

---

### 24.3 Create Profile
**Endpoint**: `POST /api/elevation`
**Auth Required**: Yes

#### Request Body
```json
{
  "profile_name": "New Elevation Profile",
  "start_point": {"lat": 19.0760, "lng": 72.8777},
  "end_point": {"lat": 18.5204, "lng": 73.8567},
  "elevation_data": [
    {"lat": 19.0760, "lng": 72.8777, "elevation": 14.3, "distance": 0},
    {"lat": 18.5204, "lng": 73.8567, "elevation": 560.2, "distance": 148500}
  ],
  "total_distance": 148500.75,
  "max_elevation": 680.5,
  "min_elevation": 14.3,
  "elevation_gain": 666.2,
  "elevation_loss": 120.0,
  "sample_count": 100
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Elevation profile created successfully",
  "data": {
    "id": 2,
    "profile_name": "New Elevation Profile"
  }
}
```

---

### 24.4 Update Profile
**Endpoint**: `PUT /api/elevation/:id`
**Auth Required**: Yes

#### Request Body
```json
{
  "profile_name": "Updated Profile Name",
  "notes": "Updated notes"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Profile updated successfully"
}
```

---

### 24.5 Delete Profile
**Endpoint**: `DELETE /api/elevation/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Profile deleted successfully"
}
```

---

### 24.6 Get All Profiles (Legacy)
**Endpoint**: `GET /api/elevation/profiles`
**Auth Required**: Yes

Same as 24.1 - Backward compatibility endpoint

---

### 24.7 Get Profile by ID (Legacy)
**Endpoint**: `GET /api/elevation/profiles/:id`
**Auth Required**: Yes

Same as 24.2 - Backward compatibility endpoint

---

### 24.8 Create Profile (Legacy)
**Endpoint**: `POST /api/elevation/profiles`
**Auth Required**: Yes

Same as 24.3 - Backward compatibility endpoint

---

### 24.9 Update Profile (Legacy)
**Endpoint**: `PUT /api/elevation/profiles/:id`
**Auth Required**: Yes

Same as 24.4 - Backward compatibility endpoint

---

### 24.10 Delete Profile (Legacy)
**Endpoint**: `DELETE /api/elevation/profiles/:id`
**Auth Required**: Yes

Same as 24.5 - Backward compatibility endpoint

---

### 24.11 Calculate Elevation
**Endpoint**: `POST /api/elevation/calculate`
**Auth Required**: Yes

#### Request Body
```json
{
  "start_point": {"lat": 19.0760, "lng": 72.8777},
  "end_point": {"lat": 18.5204, "lng": 73.8567},
  "sample_count": 100
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "elevation_data": [...],
    "total_distance": 148500.75,
    "max_elevation": 680.5,
    "min_elevation": 14.3
  }
}
```

---

## 25. Polygon Drawings (5 Endpoints)

### 25.1 Get All Polygons
**Endpoint**: `GET /api/drawings/polygon`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "polygon_name": "Construction Site A",
      "vertices": [
        {"lat": 19.0760, "lng": 72.8777},
        {"lat": 19.0770, "lng": 72.8787},
        {"lat": 19.0765, "lng": 72.8797}
      ],
      "area": 125000.50,
      "unit": "square_meters",
      "created_at": "2025-01-20T00:00:00.000Z"
    }
  ]
}
```

---

### 25.2 Get Polygon by ID
**Endpoint**: `GET /api/drawings/polygon/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "polygon_name": "Construction Site A",
    "vertices": [...],
    "area": 125000.50,
    "perimeter": 1450.25
  }
}
```

---

### 25.3 Create Polygon
**Endpoint**: `POST /api/drawings/polygon`
**Auth Required**: Yes

#### Request Body
```json
{
  "polygon_name": "New Construction Site",
  "vertices": [
    {"lat": 19.0760, "lng": 72.8777},
    {"lat": 19.0770, "lng": 72.8787},
    {"lat": 19.0765, "lng": 72.8797}
  ],
  "area": 125000.50,
  "unit": "square_meters",
  "perimeter": 1450.25,
  "fill_color": "#FF5733",
  "stroke_color": "#C70039"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Polygon created successfully",
  "data": {
    "id": 2,
    "polygon_name": "New Construction Site"
  }
}
```

---

### 25.4 Update Polygon
**Endpoint**: `PUT /api/drawings/polygon/:id`
**Auth Required**: Yes

#### Request Body
```json
{
  "polygon_name": "Updated Site Name",
  "notes": "Updated description"
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Polygon updated successfully"
}
```

---

### 25.5 Delete Polygon
**Endpoint**: `DELETE /api/drawings/polygon/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Polygon deleted successfully"
}
```

---

## 26. Circle Drawings (5 Endpoints)

### 26.1 Get All Circles
**Endpoint**: `GET /api/drawings/circle`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "circle_name": "Coverage Area - Tower 101",
      "center": {"lat": 19.0760, "lng": 72.8777},
      "radius": 5000,
      "area": 78539816.34,
      "unit": "square_meters",
      "created_at": "2025-01-20T00:00:00.000Z"
    }
  ]
}
```

---

### 26.2 Get Circle by ID
**Endpoint**: `GET /api/drawings/circle/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "circle_name": "Coverage Area - Tower 101",
    "center": {"lat": 19.0760, "lng": 72.8777},
    "radius": 5000,
    "area": 78539816.34
  }
}
```

---

### 26.3 Create Circle
**Endpoint**: `POST /api/drawings/circle`
**Auth Required**: Yes

#### Request Body
```json
{
  "circle_name": "New Coverage Area",
  "center": {"lat": 19.0760, "lng": 72.8777},
  "radius": 5000,
  "area": 78539816.34,
  "unit": "square_meters",
  "fill_color": "#33FF57",
  "stroke_color": "#00C739"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Circle created successfully",
  "data": {
    "id": 2,
    "circle_name": "New Coverage Area"
  }
}
```

---

### 26.4 Update Circle
**Endpoint**: `PUT /api/drawings/circle/:id`
**Auth Required**: Yes

#### Request Body
```json
{
  "circle_name": "Updated Coverage Area",
  "radius": 6000
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Circle updated successfully"
}
```

---

### 26.5 Delete Circle
**Endpoint**: `DELETE /api/drawings/circle/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Circle deleted successfully"
}
```

---

## 27. Sector RF (6 Endpoints)

### 27.1 Get All Sectors
**Endpoint**: `GET /api/rf/sectors`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "id": 1,
      "sector_name": "Tower 101 - Sector A",
      "center": {"lat": 19.0760, "lng": 72.8777},
      "azimuth": 45,
      "beamwidth": 65,
      "radius": 3000,
      "frequency": 2100,
      "power": 20,
      "created_at": "2025-01-20T00:00:00.000Z"
    }
  ]
}
```

---

### 27.2 Get Sector by ID
**Endpoint**: `GET /api/rf/sectors/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "id": 1,
    "sector_name": "Tower 101 - Sector A",
    "center": {"lat": 19.0760, "lng": 72.8777},
    "azimuth": 45,
    "beamwidth": 65,
    "radius": 3000,
    "frequency": 2100,
    "power": 20,
    "antenna_height": 45
  }
}
```

---

### 27.3 Create Sector
**Endpoint**: `POST /api/rf/sectors`
**Auth Required**: Yes

#### Request Body
```json
{
  "sector_name": "New Sector",
  "center": {"lat": 19.0760, "lng": 72.8777},
  "azimuth": 45,
  "beamwidth": 65,
  "radius": 3000,
  "frequency": 2100,
  "power": 20,
  "antenna_height": 45,
  "fill_color": "#5733FF",
  "stroke_color": "#3900C7"
}
```

#### Success Response (201 Created)
```json
{
  "success": true,
  "message": "Sector created successfully",
  "data": {
    "id": 2,
    "sector_name": "New Sector"
  }
}
```

---

### 27.4 Update Sector
**Endpoint**: `PUT /api/rf/sectors/:id`
**Auth Required**: Yes

#### Request Body
```json
{
  "sector_name": "Updated Sector Name",
  "power": 25
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Sector updated successfully"
}
```

---

### 27.5 Delete Sector
**Endpoint**: `DELETE /api/rf/sectors/:id`
**Auth Required**: Yes

#### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Sector deleted successfully"
}
```

---

### 27.6 Calculate Coverage
**Endpoint**: `POST /api/rf/sectors/:id/calculate`
**Auth Required**: Yes

#### Request Body
```json
{
  "terrain_data": true,
  "obstacles": true
}
```

#### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "coverage_area": 28274333.88,
    "coverage_percentage": 95.5,
    "signal_strength_map": [...]
  }
}
```

---

## 📝 Postman Collection

### Quick Setup

1. **Create Environment Variables**
```
base_url: http://localhost:5001
jwt_token: (will be set automatically after login)
```

2. **Import Collection JSON**
```json
{
  "info": {
    "name": "OptiConnect GIS - Complete API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "auth": {
    "type": "bearer",
    "bearer": [
      {
        "key": "token",
        "value": "{{jwt_token}}",
        "type": "string"
      }
    ]
  },
  "variable": [
    {
      "key": "base_url",
      "value": "http://localhost:5001",
      "type": "string"
    },
    {
      "key": "jwt_token",
      "value": "",
      "type": "string"
    }
  ]
}
```

3. **Login to Get Token**
```bash
curl -X POST http://localhost:5001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin123"}'
```

---

## 🔐 Security Best Practices

### 1. Token Management
- Store JWT tokens securely
- Never expose tokens in URLs or logs
- Implement token refresh mechanism

### 2. HTTPS Only in Production
- Use TLS 1.2 or higher
- Enforce HSTS headers
- Valid SSL certificates

### 3. Input Validation
- Validate all inputs
- Sanitize user data
- Use parameterized queries

### 4. Rate Limiting
- Respect rate limit headers
- Implement exponential backoff
- Cache responses when appropriate

### 5. Error Handling
- Never expose sensitive info in errors
- Log errors securely
- Provide user-friendly messages

---

## 📞 Support

**Documentation**: https://docs.opticonnect.com
**API Status**: https://status.opticonnect.com
**Support Email**: support@opticonnect.com
**GitHub Issues**: https://github.com/opticonnect/backend/issues

---

## 📄 Changelog

### Version 1.0.0 (January 2025)
- Initial API release
- 195+ endpoints across 27 categories
- JWT authentication
- Role-based access control
- Comprehensive audit logging
- Real-time notifications
- File import/export support
- Advanced analytics and reporting

---

**Document Generated**: January 29, 2025
**Total Endpoints Documented**: 195+
**API Version**: 1.0.0
**Last Updated**: January 2025
