# Requirements Document

## Introduction

This feature unifies the product card UI across all pages by removing border styling from the ProductCard component to match the borderless design currently used on the HomePage. The ProductCard component (`frontend/src/components/ProductCard.jsx`) displays products in both grid and list layouts with borders (`border border-gray-200`), hover effects, and comprehensive functionality including cart operations, wishlist management, badges, pricing displays, and stock indicators. This requirement ensures visual consistency across the application by removing the border styling while preserving all existing interactive features and visual effects.

## Glossary

- **ProductCard_Component**: The React component located at `frontend/src/components/ProductCard.jsx` that renders product information in grid or list layout formats
- **GridCard**: The card layout variant displayed when layout prop equals 'grid', showing products in a vertical card format
- **ListCard**: The card layout variant displayed when layout prop equals 'list', showing products in a horizontal row format
- **Border_Styling**: CSS classes `border border-gray-200` applied to card container elements that create a 1px gray border around product cards
- **Hover_Effects**: Visual transitions including scale transforms, shadow changes, and border color changes that occur on mouse hover
- **Cart_Buttons**: Interactive buttons allowing users to add products to cart or navigate to cart when product already added
- **Wishlist_Toggle**: Heart icon button allowing users to add or remove products from their wishlist
- **Badge_System**: Visual indicators including certified, new, rare, wholesale, discount percentage, and out-of-stock badges
- **Pricing_Display**: Component sections showing product price, original/compare price with strikethrough, wholesale pricing, and delivery charges
- **Stock_Overlay**: Visual overlay displayed when product stock equals zero, showing "Out of Stock" message
- **UI_System**: The complete frontend application where ProductCard is rendered across multiple pages

## Requirements

### Requirement 1

**User Story:** As a user viewing products on any page, I want product cards to have a consistent borderless appearance matching the HomePage design, so that the visual experience is unified across the entire application.

#### Acceptance Criteria

1. WHEN GridCard is rendered, THE ProductCard_Component SHALL remove the `border border-gray-200` CSS classes from the card container element
2. WHEN ListCard is rendered, THE ProductCard_Component SHALL remove the `border border-gray-200` CSS classes from the card container element
3. WHILE the border is removed, THE ProductCard_Component SHALL preserve the `rounded-lg` CSS class on card container elements
4. WHILE the border is removed, THE ProductCard_Component SHALL preserve the `bg-white` background color on card container elements
5. THE ProductCard_Component SHALL maintain all existing CSS classes except the border-related classes `border` and `border-gray-200`

### Requirement 2

**User Story:** As a user interacting with product cards, I want all hover effects to continue working properly after border removal, so that the interactive experience remains engaging and responsive.

#### Acceptance Criteria

1. WHEN a user hovers over GridCard, THE ProductCard_Component SHALL apply the `-6px` vertical translation using `whileHover={{ y: -6 }}`
2. WHEN a user hovers over GridCard, THE ProductCard_Component SHALL apply shadow effect using `hover:shadow-lg` CSS class
3. WHEN a user hovers over ListCard, THE ProductCard_Component SHALL apply the `4px` horizontal translation using `whileHover={{ x: 4 }}`
4. WHEN a user hovers over ListCard, THE ProductCard_Component SHALL apply shadow effect using `hover:shadow-lg` CSS class
5. WHEN a user hovers over any card, THE ProductCard_Component SHALL apply the red border color transition using `hover:border-[#CA2A31]` CSS class
6. WHILE the border is removed, THE ProductCard_Component SHALL preserve all Framer Motion animation configurations including duration and easing functions

### Requirement 3

**User Story:** As a user shopping for products, I want all cart and wishlist functionality to remain fully operational after UI changes, so that I can continue adding items to my cart and managing my wishlist without disruption.

#### Acceptance Criteria

1. WHEN a user clicks the "Add to Cart" button, THE ProductCard_Component SHALL execute the `onAddToCart` handler function
2. WHEN a product is in the cart, THE Cart_Buttons SHALL display "View Cart" text with ArrowRight icon
3. WHEN a product is not in the cart, THE Cart_Buttons SHALL display "Add to Cart" text with ShoppingCart icon
4. WHEN a user clicks the wishlist heart icon, THE ProductCard_Component SHALL execute the `onWishlist` handler function
5. WHEN a product is wishlisted, THE Wishlist_Toggle SHALL display filled heart with red background color
6. WHEN a product is not wishlisted, THE Wishlist_Toggle SHALL display outlined heart with white/gray background
7. IF product stock equals zero, THEN THE Cart_Buttons SHALL be disabled with `disabled:opacity-40` and `disabled:cursor-not-allowed` CSS classes
8. THE ProductCard_Component SHALL preserve all existing button styling, positioning, and icon configurations

### Requirement 4

**User Story:** As a user browsing products, I want all badges and visual indicators to remain visible and correctly positioned after border removal, so that I can quickly identify product attributes like certification, discounts, and availability.

#### Acceptance Criteria

1. WHEN a product includes 'certified' tag, THE Badge_System SHALL display the green "Certified" badge with CheckCircle icon
2. WHEN a product includes 'new' tag, THE Badge_System SHALL display the red "New" badge with Sparkles icon
3. WHEN a product includes 'rare' tag, THE Badge_System SHALL display the purple "Rare" badge with Sparkles icon
4. WHEN a product has wholesale pricing, THE Badge_System SHALL display the blue "Wholesale Price" badge in GridCard
5. WHEN a product has original_price or compare_price greater than current price, THE Badge_System SHALL display discount percentage badge
6. IF product stock equals zero, THEN THE Stock_Overlay SHALL display with black semi-transparent background and "Out of Stock" text
7. THE Badge_System SHALL maintain all existing badge positioning using absolute positioning classes
8. THE Badge_System SHALL preserve all badge styling including font sizes, colors, borders, and icon sizes

### Requirement 5

**User Story:** As a user comparing products, I want pricing information to remain clear and correctly formatted after UI changes, so that I can make informed purchasing decisions.

#### Acceptance Criteria

1. WHEN a user is a wholesaler with wholesale_price available, THE Pricing_Display SHALL show wholesale_price as the primary price
2. WHEN a user is not a wholesaler, THE Pricing_Display SHALL show the standard price as the primary price
3. WHEN wholesale discount exists, THE Pricing_Display SHALL show the standard price with line-through styling
4. WHEN original_price or compare_price exceeds current price, THE Pricing_Display SHALL show the higher price with line-through styling
5. WHEN delivery_charge is present, THE Pricing_Display SHALL show "+ ₹{delivery_charge} delivery" in gray color
6. WHEN delivery_charge is not present or zero, THE Pricing_Display SHALL show "Free Delivery" in green color
7. THE Pricing_Display SHALL format all currency values using the formatINR utility function
8. THE Pricing_Display SHALL maintain all existing font families, sizes, weights, and color specifications

### Requirement 6

**User Story:** As a user viewing products in list layout, I want all list-specific elements to remain properly positioned and functional after border removal, so that the horizontal layout continues to work correctly.

#### Acceptance Criteria

1. WHEN ListCard is rendered, THE ProductCard_Component SHALL display product image with 28x28 dimensions using `w-28 h-28` CSS classes
2. WHEN ListCard is rendered, THE ProductCard_Component SHALL display custom_id badge when custom_id exists
3. WHEN ListCard is rendered, THE ProductCard_Component SHALL show product size information when size property exists
4. WHEN ListCard is rendered, THE ProductCard_Component SHALL display in-stock indicator with green dot when stock is greater than zero
5. WHEN ListCard is rendered, THE ProductCard_Component SHALL display out-of-stock indicator with red dot when stock equals zero
6. THE ListCard SHALL maintain flexbox layout with `flex items-stretch gap-4 p-4` CSS classes
7. THE ListCard SHALL preserve action buttons positioning in flex column on the right side
8. THE ProductCard_Component SHALL maintain all existing spacing, padding, and gap configurations for ListCard

### Requirement 7

**User Story:** As a developer maintaining the codebase, I want the border removal to be implemented through minimal CSS changes, so that the code remains maintainable and the risk of introducing bugs is minimized.

#### Acceptance Criteria

1. THE ProductCard_Component SHALL remove only the border-related CSS classes without modifying component structure
2. THE ProductCard_Component SHALL not modify any JavaScript logic, state management, or event handlers
3. THE ProductCard_Component SHALL not alter any props, hooks, or component exports
4. THE ProductCard_Component SHALL preserve all existing imports including Framer Motion, Lucide icons, and store hooks
5. THE ProductCard_Component SHALL maintain identical functionality for video detection, image fallbacks, and error handling
6. THE ProductCard_Component SHALL preserve all inline styles and style attribute configurations
7. THE ProductCard_Component SHALL maintain all conditional rendering logic for badges, overlays, and pricing variations
8. THE ProductCard_Component SHALL not modify the TagBadges subcomponent or its usage
