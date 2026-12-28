# 🔧 Wholesale Application Database Trigger Fix

## ⚠️ Problem

When submitting a wholesale application, you get this error:
```
column "type" of relation "admin_notifications" does not exist
```

## 🔍 Root Cause

There's a **database trigger** on the `wholesale_applications` table that automatically creates an admin notification when a new application is inserted. This trigger is trying to insert a record into `admin_notifications` table with a column called `type`, but that column doesn't exist (the table uses `event_type` instead).

## ✅ Solution Options

### Option 1: Add Missing Column (RECOMMENDED)

Run this SQL in your Supabase SQL Editor:

```sql
-- Add 'type' column to admin_notifications table
ALTER TABLE admin_notifications 
ADD COLUMN IF NOT EXISTS type TEXT;

-- If you have event_type column, copy its values
UPDATE admin_notifications 
SET type = event_type 
WHERE type IS NULL AND event_type IS NOT NULL;
```

### Option 2: Disable the Trigger Temporarily

1. **Find the trigger name:**
```sql
SELECT trigger_name, event_manipulation, action_statement
FROM information_schema.triggers
WHERE event_object_table = 'wholesale_applications';
```

2. **Disable it:**
```sql
ALTER TABLE wholesale_applications 
DISABLE TRIGGER [trigger_name_from_above];
```

3. **Test the application submission**

4. **Re-enable later:**
```sql
ALTER TABLE wholesale_applications 
ENABLE TRIGGER [trigger_name_from_above];
```

### Option 3: Fix the Trigger

If you can access the trigger definition, update it to use `event_type` instead of `type`:

```sql
-- Example trigger fix (adjust based on your actual trigger)
CREATE OR REPLACE FUNCTION notify_admin_wholesale_application()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO admin_notifications (
    event_type,  -- Changed from 'type'
    severity,
    title,
    message,
    related_user_id,
    created_at
  ) VALUES (
    'wholesale_application_submitted',
    'INFO',
    'New Wholesale Application',
    'New application from ' || NEW.full_name,
    NEW.user_id,
    NOW()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
```

## 🚀 Quick Fix Steps

### Step 1: Open Supabase Dashboard
1. Go to https://supabase.com/dashboard
2. Select your project
3. Click "SQL Editor" in the sidebar

### Step 2: Run the Fix SQL
Copy and paste this into the SQL editor and click "Run":

```sql
-- Quick fix: Add type column
ALTER TABLE admin_notifications 
ADD COLUMN IF NOT EXISTS type TEXT;

-- Set default value for existing rows
UPDATE admin_notifications 
SET type = COALESCE(event_type, 'general')
WHERE type IS NULL;

-- Success message
SELECT 'Column added successfully!' as status;
```

### Step 3: Test Application Submission
1. Go back to: http://localhost:5173/wholesale/application
2. Fill out the form
3. Click "Submit Application"
4. Should now work! ✅

## 📋 Verification

After applying the fix, verify it works:

```sql
-- Check the column exists
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'admin_notifications' 
AND column_name = 'type';

-- Should return one row with column_name = 'type'
```

## 🧪 Test the Fix

Run this in your backend folder:
```bash
node check-wholesale-table.js
```

Should show: ✅ Insert successful!

## 📊 Understanding the Issue

**What's Happening:**

1. User submits wholesale application form
2. Backend tries to INSERT into `wholesale_applications` table
3. Database trigger fires automatically
4. Trigger tries to INSERT into `admin_notifications` with `type` column
5. ❌ ERROR: Column doesn't exist
6. Entire transaction rolls back
7. Application not saved

**After Fix:**

1. User submits wholesale application form
2. Backend tries to INSERT into `wholesale_applications` table
3. Database trigger fires automatically
4. Trigger successfully INSERTs into `admin_notifications` with `type` column
5. ✅ SUCCESS
6. Application saved with status "pending"
7. Admin can review and approve

## 🎯 Next Steps After Fix

1. ✅ Run the SQL fix in Supabase
2. ✅ Test application submission
3. ✅ Applications will be saved successfully
4. ✅ Admin can review at `/admin/wholesale`
5. ✅ Admin can approve/reject applications
6. ✅ Approved users get wholesale access automatically

## 📝 Alternative: Temporary Workaround

If you can't modify the database immediately, you can bypass the trigger by using a different approach. Contact your database admin or:

1. Use direct SQL INSERT instead of Supabase client
2. Disable trigger temporarily
3. Create applications through a different table first
4. Manually move them to wholesale_applications later

## 🆘 If Still Not Working

Check the backend logs for the exact error:
```bash
# Backend should show:
Error submitting wholesale application: {
  code: '42703',
  details: null,
  hint: null,
  message: 'column "type" of relation "admin_notifications" does not exist'
}
```

This confirms it's a database schema issue, not a code issue.

## ✅ Summary

**Problem:** Database trigger expects `type` column that doesn't exist  
**Solution:** Add the `type` column to `admin_notifications` table  
**Time:** 30 seconds to fix  
**Impact:** All wholesale applications will work after fix  

---

**Once fixed, the entire wholesale approval workflow will work perfectly:**
- ✅ Users submit applications
- ✅ Applications saved with "pending" status
- ✅ Admin reviews and approves
- ✅ Users automatically get wholesale access
- ✅ Email notifications sent (if configured)
