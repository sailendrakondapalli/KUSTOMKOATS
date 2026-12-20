# Deployment Checklist - Direct Payment Flow

## ✅ Code Changes (Already Done)
- [x] Created Supabase Edge Function: `supabase/functions/verify-razorpay-payment/index.ts`
- [x] Updated frontend service: `frontend/src/services/orderService.js`
- [x] RPC function exists: `update_order_payment_status` (from migration046)

## 📋 Deployment Steps (You Need to Do)

### Pre-Deployment
- [ ] Verify you have Supabase CLI installed: `supabase --version`
  - If not: `npm install -g supabase`
- [ ] Have your Razorpay Key Secret ready (from https://dashboard.razorpay.com/)

### Deploy to Supabase
- [ ] Open terminal in project root: `cd c:\Users\saile\Desktop\huhu\KUSTOMKOATS`
- [ ] Login to Supabase: `supabase login`
- [ ] Link project: `supabase link --project-ref YOUR_PROJECT_REF`
- [ ] Deploy function: `supabase functions deploy verify-razorpay-payment`
- [ ] Set secret: `supabase secrets set RAZORPAY_KEY_SECRET=your_key_here`

### Verify Setup
- [ ] Run `TEST_DIRECT_PAYMENT.sql` in Supabase SQL Editor
  - All checks should pass ✅
- [ ] Check Edge Function appears in Supabase Dashboard → Edge Functions
- [ ] Check secret is set: `supabase secrets list`

### Test Payment Flow
- [ ] Make a test payment on your website (₹1)
- [ ] Payment should complete successfully (no "Payment verification failed" error)
- [ ] Check order in database: `payment_status = 'paid'`, `order_status = 'confirmed'`
- [ ] Check email_queue has 3 entries (customer, business, admin)
- [ ] Check Edge Function logs for success messages

### Monitor
- [ ] Watch Edge Function logs during first few real payments
- [ ] Check for any errors in Supabase Dashboard → Edge Functions → Logs
- [ ] Verify emails are being sent (check email processor)

## 🚨 Rollback Plan
If anything goes wrong:
1. Revert `frontend/src/services/orderService.js` to previous version
2. Change `supabase.functions.invoke` back to `api.payment.verifyRazorpay`
3. Redeploy frontend
4. Old Render backend will handle payments again

## 📊 Success Criteria
- [ ] Test payment completes without errors
- [ ] Order status updates to "confirmed"
- [ ] Payment status updates to "paid"
- [ ] 3 emails queued in email_queue
- [ ] Customer receives confirmation email
- [ ] No errors in Edge Function logs

## 📝 Post-Deployment
- [ ] Document the new flow for your team
- [ ] Update any internal documentation
- [ ] Consider migrating other Render endpoints to Supabase
- [ ] Monitor Supabase Edge Function usage/costs

## 🆘 Support
If you get stuck:
1. Read `DEPLOY_DIRECT_PAYMENT_FLOW.md` for detailed instructions
2. Run `TEST_DIRECT_PAYMENT.sql` to diagnose issues
3. Check Edge Function logs in Supabase Dashboard
4. Check Razorpay Dashboard for payment status
5. Verify RAZORPAY_KEY_SECRET matches your KEY_ID (test vs live)

## ⏱️ Estimated Time
- Setup: 10 minutes
- Testing: 5 minutes
- Verification: 5 minutes
**Total: ~20 minutes**
