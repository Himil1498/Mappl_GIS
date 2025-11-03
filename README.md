# OptiConnect GIS Database Setup Guide

## 📦 What You Have

A complete SQL script that creates **35 tables** for your OptiConnect GIS Platform in one go!

## 🚀 Quick Start

### Step 1: Change Database Name (Optional)

Open `complete_database_setup.sql` and find this line:

```sql
SET @DB_NAME = 'opticonnect_gis';  -- ⚠️ CHANGE THIS TO YOUR DESIRED DATABASE NAME
```

Change `'opticonnect_gis'` to whatever you want your database to be named.

### Step 2: Run the Script

Choose your preferred method:

#### Method A: MySQL Workbench
1. Open MySQL Workbench
2. Connect to your MySQL server
3. Click **File** → **Open SQL Script**
4. Select `complete_database_setup.sql`
5. Click the ⚡ lightning bolt icon (Execute)

#### Method B: MySQL Command Line
```bash
mysql -u root -p < complete_database_setup.sql
```

#### Method C: phpMyAdmin
1. Log into phpMyAdmin
2. Click **Import** tab
3. Choose `complete_database_setup.sql`
4. Click **Go**

### Step 3: Verify Installation

The script will automatically show you:
- ✅ Total number of tables created
- 📋 List of all table names

## 📊 What Gets Created

### Database
- **Name**: opticonnect_gis (or your custom name)
- **Charset**: utf8mb4
- **Collation**: utf8mb4_unicode_ci
- **Engine**: InnoDB

### All 35 Tables

1. **users** - User accounts and authentication
2. **regions** - Geographic regions with hierarchy
3. **user_regions** - User region access permissions
4. **region_requests** - Region access requests
5. **groups** - User groups for organization
6. **group_members** - Members of each group
7. **permissions** - System permissions definitions
8. **role_permissions** - Permissions assigned to roles
9. **distance_measurements** - Distance measurement tool with elevation
10. **elevation_profiles** - Elevation profile tool data
11. **polygon_drawings** - Polygon drawing tool data
12. **circle_drawings** - Circle drawing tool data
13. **sector_rf** - RF sector coverage tool data
14. **infrastructure** - Telecom infrastructure assets
15. **bookmarks** - User saved map bookmarks
16. **user_map_preferences** - User-specific map preferences
17. **layers** - Map layers for visualization
18. **search_history** - User search history tracking
19. **notifications** - User notifications system
20. **audit_logs** - Comprehensive audit logging
21. **analytics_events** - User analytics and behavior tracking
22. **tool_usage_stats** - GIS tool usage statistics
23. **data_hub_files** - GIS data hub uploaded files
24. **password_reset_requests** - Password reset request management
25. **temporary_access_log** - Temporary access audit trail
26. **system_settings** - System-wide configuration settings
27. **email_queue** - Email queue for async sending
28. **sessions** - Active user sessions
29. **api_keys** - API key management
30. **webhooks** - Webhook integrations
31. **features_toggle** - Feature flag management
32. **report_templates** - Custom report templates
33. **generated_reports** - Generated report history
34. **comments** - Comments system
35. **attachments** - File attachments

## ⚠️ Important Warnings

1. **Data Loss**: This script will **DROP** the existing database if it exists. All data will be lost!
2. **Backup First**: Always backup your existing database before running this script
3. **Permissions**: Make sure you have CREATE and DROP privileges on your MySQL server

## 🔧 Troubleshooting

### "Access Denied" Error
**Solution**: Make sure your MySQL user has the necessary privileges:
```sql
GRANT ALL PRIVILEGES ON *.* TO 'your_username'@'localhost';
FLUSH PRIVILEGES;
```

### "Database already exists" Error
**Solution**: The script handles this automatically by dropping the existing database first.

### Foreign Key Errors
**Solution**: The script creates tables in the correct order to satisfy all foreign key dependencies.

## 📝 Next Steps After Setup

1. **Create Admin User**:
```sql
INSERT INTO users (name, email, password, role, email_verified, is_active) 
VALUES ('Admin', 'admin@example.com', '$2a$10$...', 'Admin', true, true);
```

2. **Add Regions**:
```sql
INSERT INTO regions (name, code, type, center_lat, center_lng) 
VALUES ('India', 'IN', 'Country', 20.5937, 78.9629);
```

3. **Configure System Settings**:
```sql
INSERT INTO system_settings (setting_key, setting_value, category) 
VALUES ('site_name', 'OptiConnect GIS', 'general');
```

## 💾 Database Backup

### Create Backup
```bash
mysqldump -u root -p opticonnect_gis > backup_$(date +%Y%m%d).sql
```

### Restore Backup
```bash
mysql -u root -p opticonnect_gis < backup_20250101.sql
```

## 📚 Additional Resources

- **Full Documentation**: See original DATABASE_COMPLETE_SETUP.md
- **Sample Data**: Refer to the "Sample Data / Seed Queries" section
- **Common Queries**: Check the "Common Queries" section for everyday operations

## ✅ Verification Checklist

After running the script, verify:
- [ ] Database created successfully
- [ ] 35 tables created
- [ ] No errors in console/log
- [ ] All foreign keys working
- [ ] All indexes created

## 🤝 Support

If you encounter issues:
1. Check MySQL error logs
2. Verify MySQL version (8.0+ required)
3. Ensure proper user privileges
4. Review the troubleshooting section in the documentation

---

**Version**: 1.0  
**Last Updated**: 2025  
**Compatible With**: MySQL 8.0+, MariaDB 10.5+
