@echo off
echo ===================================================
echo   KUSTOM KOATS - Push to GitHub
echo ===================================================
echo.
echo This will commit and push:
echo   - Email Management Dashboard
echo   - Hierarchical Media Storage System
echo.
echo Press Ctrl+C to cancel, or
pause

echo.
echo [1/4] Checking git status...
git status

echo.
echo [2/4] Adding all files...
git add frontend/src/pages/admin/AdminEmailsPage.jsx
git add frontend/src/services/emailService.js
git add frontend/src/App.jsx
git add frontend/src/components/admin/KKAdminLayout.jsx
git add backend/services/hierarchicalFtpStorage.js
git add backend/routes/productMedia.js
git add backend/scripts/migrateAllProductMedia.js
git add backend/server.js
git add database/migrations/migration042.sql
git add EMAIL_IMPLEMENTATION_COMPLETE.txt
git add HIERARCHICAL_MEDIA_STORAGE_GUIDE.md
git add HIERARCHICAL_STORAGE_IMPLEMENTATION_SUMMARY.txt

echo.
echo [3/4] Committing changes...
git commit -m "Add email management dashboard and hierarchical media storage system" -m "Email System:" -m "- Admin email management dashboard with 3 tabs" -m "- Email API service client" -m "- Navigation integration" -m "- Real-time statistics and monitoring" -m "" -m "Hierarchical Media Storage:" -m "- UUID-based hierarchical FTP structure" -m "- Product media upload/delete/list APIs" -m "- Safe migration from old structure" -m "- Automatic metadata change handling" -m "- Batch migration script" -m "- Comprehensive documentation"

echo.
echo [4/4] Pushing to GitHub...
git push origin main

echo.
echo ===================================================
echo   ✓ Push Complete!
echo ===================================================
echo.
echo Next steps:
echo   1. Wait for Render backend deployment
echo   2. Wait for Vercel frontend deployment
echo   3. Run database migration in Supabase
echo.
pause
