@echo off
echo ========================================
echo Pushing orderController.js Fix to GitHub
echo ========================================
echo.

cd /d "C:\Users\saile\Desktop\huhu\KUSTOMKOATS"

echo Adding files...
git add backend/src/controllers/orderController.js PRODUCTION_ORDER_ERROR_FIX.md PUSH_THIS_FIX_NOW.md PUSH_FIX.bat

echo.
echo Committing...
git commit -m "Fix production orderService.checkAdminRole error"

echo.
echo Pushing to GitHub...
git push origin database-and-backend-organization

echo.
echo ========================================
echo Done! Render will auto-deploy in ~2-3 minutes
echo ========================================
echo.
pause
