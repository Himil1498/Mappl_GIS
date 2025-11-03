# Database Migration Instructions

## Create user_sessions Table

You need to run the SQL migration to create the missing `user_sessions` table.

### Option 1: Using MySQL Workbench
1. Open MySQL Workbench
2. Connect to your database: `localhost:3306` with user `root`
3. Open the file: `Backend/migrations/create_user_sessions_table.sql`
4. Click the "Execute" button (⚡ icon) or press Ctrl+Shift+Enter
5. Verify the table was created: `SHOW TABLES;`

### Option 2: Using MySQL Command Line
1. Open Command Prompt or PowerShell
2. Navigate to the project directory:
   ```bash
   cd C:\Users\hkcha\OneDrive\Desktop\Mapple_GIS\Backend\migrations
   ```
3. Run the migration:
   ```bash
   mysql -u root -p opticonnect_gis < create_user_sessions_table.sql
   ```
4. Enter password when prompted: `H!m!l@1498@!!`

### Option 3: Using phpMyAdmin (if installed)
1. Open phpMyAdmin in your browser
2. Select the `opticonnect_gis` database
3. Click the "SQL" tab
4. Copy and paste the contents of `create_user_sessions_table.sql`
5. Click "Go" to execute

### Verify Migration
After running the migration, verify the table exists:
```sql
USE opticonnect_gis;
SHOW TABLES LIKE 'user_sessions';
DESCRIBE user_sessions;
```

You should see a table with the following columns:
- id
- session_token
- user_id
- ip_address
- device_info
- created_at
- expires_at
- last_activity
- is_active
