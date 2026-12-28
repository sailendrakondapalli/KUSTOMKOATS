# 📍 WHERE TO ADD BANNERS - Complete Guide

## 🎯 Quick Answer

**Admin Interface:** http://localhost:5173/admin/page-banners

You can add banners to ANY page on your website!

---

## 📋 STEP 1: Run SQL Migration First

Before you can add banners, run this SQL in Supabase:

1. Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl
2. Click **SQL Editor** (left sidebar)
3. Click **New Query**
4. Copy ALL the code from: `database/migrations/migration048_page_banners.sql`
5. Paste and click **RUN**

---

## 🎨 STEP 2: Restart Backend Server

```bash
# Stop backend if running (Ctrl+C)
cd backend
npm run dev
```

---

## 🖼️ STEP 3: Add Banners via Admin

### Access Admin Panel
1. Go to: **http://localhost:5173/admin/page-banners**
2. Click **"Add Banner"** button

### Create a Banner
Fill in the form:
- **Page**: Choose where to show it (Home, About, Products, etc.)
- **Upload Image**: Click "Choose File" and upload your banner image
- **Title**: Main heading (e.g., "Welcome to Kustom Koats")
- **Subtitle**: Subheading (e.g., "Premium Automotive Coatings")
- **Link URL**: Where to go when clicked (e.g., `/products`)
- **Link Text**: Button text (e.g., "Shop Now")
- **Display Order**: 0 = first, 1 = second, etc.
- **Active**: ✅ Check to show, ❌ Uncheck to hide

### Save
Click **"Create Banner"**

---

## 📄 AVAILABLE PAGES TO ADD BANNERS

### 1. **HOME PAGE** (`pageIdentifier: "home"`)
- Shows on main homepage
- Perfect for promotions, new products, announcements

### 2. **ABOUT PAGE** (`pageIdentifier: "about"`)
- Shows on /about page
- Good for company story, team intro

### 3. **CONTACT PAGE** (`pageIdentifier: "contact"`)
- Shows on /contact page
- Good for special offers, support info

### 4. **PRODUCTS PAGE** (`pageIdentifier: "products"`)
- Shows on /products page
- Perfect for featured products, sales

### 5. **CATEGORY PAGES**
- **Xtreme Kolorz**: `pageIdentifier: "category-xtreme-kolorz"`
- **Xtreme Wrap**: `pageIdentifier: "category-xtreme-wrap"`
- **Accessories**: `pageIdentifier: "category-accessories"`

### 6. **ANY CUSTOM PAGE**
You can create NEW page identifiers for ANY page:
- `pageIdentifier: "wholesale"`
- `pageIdentifier: "gallery"`
- `pageIdentifier: "events"`
- `pageIdentifier: "kulture-journal"`
- Whatever you want!

---

## 💻 STEP 4: Display Banners on Pages (Developer)

After creating banners in admin, add them to pages:

### Example 1: Add to Home Page

```jsx
// File: frontend/src/pages/HomePage.jsx

import PageBanner from '../components/PageBanner'

export default function HomePage() {
  return (
    <div>
      {/* Add banner at top */}
      <PageBanner pageIdentifier="home" />
      
      {/* Rest of your page content */}
      <section>
        {/* Existing home page content */}
      </section>
    </div>
  )
}
```

### Example 2: Add to About Page

```jsx
// File: frontend/src/pages/about/AboutPage.jsx

import PageBanner from '../../components/PageBanner'

export default function AboutPage() {
  return (
    <div>
      {/* Add banner at top */}
      <PageBanner pageIdentifier="about" />
      
      {/* Rest of about page content */}
    </div>
  )
}
```

### Example 3: Add to Products Page

```jsx
// File: frontend/src/pages/ProductsPage.jsx

import PageBanner from '../components/PageBanner'

export default function ProductsPage() {
  return (
    <div>
      {/* Add banner at top */}
      <PageBanner pageIdentifier="products" />
      
      {/* Rest of products page */}
    </div>
  )
}
```

### Example 4: Add to Category Pages

```jsx
// File: frontend/src/pages/CategoryPage.jsx

import PageBanner from '../components/PageBanner'
import { useParams } from 'react-router-dom'

export default function CategoryPage() {
  const { categorySlug } = useParams()
  
  return (
    <div>
      {/* Add banner based on category */}
      <PageBanner pageIdentifier={`category-${categorySlug}`} />
      
      {/* Rest of category page */}
    </div>
  )
}
```

---

## 🎯 WHAT SECTIONS CAN YOU UPDATE?

### In Admin Panel (http://localhost:5173/admin/page-banners)

You can UPDATE these sections for each banner:

#### 1. **IMAGE**
- Upload new image via FTP
- Change existing image URL
- Replace banner photo

#### 2. **TEXT CONTENT**
- **Title**: Main heading text
- **Subtitle**: Secondary text below title

#### 3. **CALL-TO-ACTION**
- **Link URL**: Where button goes (e.g., `/products`, `/shop`)
- **Link Text**: Button label (e.g., "Shop Now", "Learn More", "Get Started")

#### 4. **DISPLAY SETTINGS**
- **Page**: Move banner to different page
- **Display Order**: Reorder banners (if multiple on same page)
- **Active Status**: Hide/show without deleting

---

## 🔄 MULTIPLE BANNERS = AUTO CAROUSEL

If you add multiple banners to the same page:
- ✅ Auto-sliding carousel (changes every 5 seconds)
- ✅ Navigation arrows (← →)
- ✅ Dot indicators at bottom
- ✅ Manual navigation (users can click arrows/dots)

### Example: 3 Banners on Home Page
1. Create banner with `pageIdentifier: "home"`, `display_order: 0`
2. Create banner with `pageIdentifier: "home"`, `display_order: 1`
3. Create banner with `pageIdentifier: "home"`, `display_order: 2`

Result: Automatic carousel with 3 slides!

---

## 📊 BANNER MANAGEMENT ACTIONS

### In Admin Panel You Can:

#### ✅ **CREATE**
- Click "Add Banner" button
- Fill form
- Upload image
- Save

#### ✏️ **EDIT**
- Click pencil icon (✏️) next to any banner
- Update any field
- Save changes

#### 🗑️ **DELETE**
- Click trash icon (🗑️) next to any banner
- Confirm deletion
- Banner removed permanently

#### 👁️ **HIDE/SHOW**
- Edit banner
- Uncheck "Active" to hide (keeps banner but doesn't show)
- Check "Active" to show again

#### 🔢 **REORDER**
- Edit banner
- Change "Display Order" number
- Lower number = shows first

---

## 🎨 BANNER IMAGE SPECS

### Recommended Dimensions:
- **Width**: 1920px (minimum 1200px)
- **Height**: 400-600px
- **Aspect Ratio**: 16:9 or 3:1 work well
- **File Format**: JPG or PNG
- **File Size**: Under 2MB for fast loading

### Upload via Admin:
1. Click "Choose File" in admin form
2. Select image from computer
3. Image automatically uploads to FTP
4. URL appears in form
5. See preview immediately

---

## 📍 PAGES THAT ALREADY EXIST (Ready to Add Banners)

Just create banners with these page identifiers:

| Page | URL | Page Identifier |
|------|-----|-----------------|
| Home | `/` | `home` |
| About | `/about` | `about` |
| Contact | `/contact` | `contact` |
| Products | `/products` | `products` |
| Colors | `/colors` | `colors` |
| Xtreme Kolorz | `/category/xtreme-kolorz` | `category-xtreme-kolorz` |
| Xtreme Wrap | `/category/xtreme-wrap` | `category-xtreme-wrap` |
| Accessories | `/category/accessories` | `category-accessories` |
| Shop | `/shop` | `shop` |
| Gallery | `/gallery` | `gallery` |
| Events | `/events` | `events` |
| Packages | `/packages` | `packages` |
| FAQ | `/faq` | `faq` |
| Testimonials | `/testimonials` | `testimonials` |
| Wholesale | `/wholesale` | `wholesale` |
| Kustom Kultor | `/kustom-kultor` | `kustom-kultor` |

---

## 🚀 QUICK START CHECKLIST

1. ✅ Run SQL migration in Supabase
2. ✅ Restart backend server
3. ✅ Go to http://localhost:5173/admin/page-banners
4. ✅ Click "Add Banner"
5. ✅ Choose page (e.g., "Home Page")
6. ✅ Upload image
7. ✅ Add title and subtitle
8. ✅ Add link URL and button text
9. ✅ Check "Active"
10. ✅ Click "Create Banner"
11. ✅ Add `<PageBanner pageIdentifier="home" />` to HomePage.jsx
12. ✅ Refresh page to see banner!

---

## 🎯 REAL EXAMPLES

### Example 1: Welcome Banner on Home
- **Page**: Home Page
- **Title**: "Welcome to Kustom Koats"
- **Subtitle**: "Premium Automotive Pearl Coatings"
- **Image**: Upload hero image
- **Link URL**: `/products`
- **Link Text**: "Shop Now"

### Example 2: Sale Banner on Products
- **Page**: Products Page
- **Title**: "50% OFF Summer Sale"
- **Subtitle**: "Limited Time Offer on All Xtreme Kolorz"
- **Image**: Upload sale banner
- **Link URL**: `/category/xtreme-kolorz`
- **Link Text**: "Shop Sale"

### Example 3: Info Banner on About
- **Page**: About Page
- **Title**: "Our Story"
- **Subtitle**: "30 Years of Innovation in Automotive Coatings"
- **Image**: Upload team/factory photo
- **Link URL**: (leave empty for no button)
- **Link Text**: (leave empty)

---

## 💡 PRO TIPS

1. **Multiple Banners**: Add 3-5 banners per page for variety
2. **High Quality Images**: Use professional photos for best impact
3. **Clear CTAs**: Use action words like "Shop Now", "Learn More", "Get Started"
4. **Test on Mobile**: Banners are responsive, check on phone
5. **Update Regularly**: Change banners for seasons, sales, events
6. **Inactive Banners**: Uncheck "Active" to hide without deleting (useful for seasonal banners)

---

## ❓ TROUBLESHOOTING

### Banner Not Showing?
1. Check banner is marked "Active" ✅
2. Verify correct page identifier
3. Make sure `<PageBanner />` added to page component
4. Check browser console for errors

### Image Not Uploading?
1. Check FTP credentials in backend/.env
2. Try pasting image URL directly
3. Verify image file is under 10MB
4. Check image format (JPG/PNG)

### Admin Page Not Loading?
1. Verify you're logged in as admin
2. Check backend server is running
3. Verify SQL migration ran successfully
4. Clear browser cache

---

## 🎉 YOU'RE READY!

The banner system is fully set up. Just:
1. Run SQL migration
2. Restart backend
3. Go to admin panel
4. Start creating banners!

**Admin URL**: http://localhost:5173/admin/page-banners
