# Banner Size Requirements - Kustom Koats

## Standard Banner Dimensions

All banners (category and subcategory) must adhere to these exact dimensions for optimal display across devices.

### Desktop Banners
- **Width**: 2048 px
- **Height**: 683 px
- **Aspect Ratio**: 3:1 (landscape)
- **Format**: WebP (preferred) or JPG/PNG
- **File Size**: < 500 KB (recommended)
- **Screen Breakpoint**: ≥768 px

### Mobile Banners
- **Width**: 1024 px
- **Height**: 1536 px
- **Aspect Ratio**: 2:3 (portrait)
- **Format**: WebP (preferred) or JPG/PNG
- **File Size**: < 300 KB (recommended)
- **Screen Breakpoint**: <768 px

## Implementation

### Admin Pages
Both `AdminCategoryBannersPage.jsx` and `AdminSubcategoryBannersPage.jsx` have been updated with:

1. **Visual Size Guidelines** - Helper text showing exact dimensions
2. **Image Validation** - Checks uploaded images match required dimensions
3. **Preview Thumbnails** - Shows correctly proportioned previews
4. **User-Friendly Errors** - Clear messages when dimensions are incorrect

### Frontend Display
Category and subcategory pages automatically use:
- Desktop banner on screens ≥768px
- Mobile banner on screens <768px
- Fallback to desktop banner if mobile banner not provided

## Why These Sizes?

### Desktop (2048 × 683)
- **3:1 ratio**: Perfect for wide hero sections
- **2048px width**: Retina display ready (1024px @ 2x)
- **683px height**: Ideal viewing height without excessive scrolling
- **Fits**: Desktop, laptop, tablet landscape

### Mobile (1024 × 1536)
- **2:3 ratio**: Optimal for portrait orientation
- **1024px width**: Retina ready for mobile (512px @ 2x)
- **1536px height**: Comfortable vertical scroll
- **Fits**: Phone portrait, small tablets

## Best Practices

### For Designers
1. Design at exact dimensions (no resizing needed)
2. Keep important content in center 60% (safe zone)
3. Test text readability over image
4. Export as WebP for best quality/size ratio

### For Admins
1. Upload exact size images - no stretching/cropping
2. Provide both desktop AND mobile versions
3. Test on actual devices before publishing
4. Compress images before upload (use TinyPNG or similar)

### Image Optimization Tips
- Use WebP format (40% smaller than JPEG)
- Optimize with tools like TinyPNG, Squoosh, or ImageOptim
- Keep file sizes under recommended limits
- Use descriptive filenames (e.g., `xtreme-kolorz-hero-desktop.webp`)

## Validation Rules

Admin panels now enforce:
- ✅ Exact dimension matching (2048×683 for desktop, 1024×1536 for mobile)
- ✅ File type validation (images only)
- ✅ File size limits (< 10MB)
- ✅ Automatic rejection of incorrect dimensions with helpful error messages

## Example File Names
```
xtreme-kolorz-hero-desktop-2048x683.webp
xtreme-kolorz-hero-mobile-1024x1536.webp
xtreme-wrap-banner-desktop-2048x683.webp
xtreme-wrap-banner-mobile-1024x1536.webp
accessories-hero-desktop-2048x683.webp
accessories-hero-mobile-1024x1536.webp
```

## Testing Checklist

After uploading banners:
- [ ] Desktop view looks sharp on 1920px+ screens
- [ ] Mobile view displays correctly on iPhone/Android
- [ ] Text overlays are readable
- [ ] CTA buttons are clickable
- [ ] Loading time is acceptable (< 2 seconds)
- [ ] Images don't pixelate on retina displays
