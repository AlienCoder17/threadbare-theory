# Threadbare Theory - PRD

## Overview
Luxury e-commerce website for curated fashion collections. Dark/gold theme, interactive design.

## Architecture
- **Frontend**: React 19 + Tailwind CSS + Shadcn UI + Framer Motion
- **Backend**: FastAPI + MongoDB (Motor async driver)
- **AI Chat**: Claude Sonnet 4.5 via Emergent integrations
- **Auth**: JWT (email/password) + Emergent Google OAuth

## User Personas
- Fashion-conscious adults shopping for curated outfits
- Gift shoppers browsing accessories
- Style-curious users exploring outfit combinations

## Core Requirements
- Shop page with category filters (Men, Women, Accessories, Shoes)
- Product detail pages with size/color selection
- Style Lab (outfit customizer with accessory add-ons)
- Shopping cart with quantity management
- AI chatbot for customer support
- User authentication (JWT + Google OAuth)
- Extensible skeleton for future products/features

## What's Been Implemented (March 2026)
- Full backend API: Auth, Products CRUD, Cart, Chat, Outfits, Seed data
- Homepage with hero, featured products, category grid, Style Lab CTA, footer
- Shop page with category tabs and product grid
- Product detail page with size/color selectors and add-to-cart
- Style Lab with curated outfits and accessory toggling
- Cart page with quantity controls and order summary
- Auth page with JWT login/register and Google OAuth
- AI Chat widget (Claude Sonnet 4.5) - floating bottom-right
- 16 placeholder products seeded (4 per category)
- 2 curated outfits seeded

## Prioritized Backlog
### P0 (Critical for Launch)
- [ ] Payment integration (Stripe)
- [ ] Order management system
- [ ] Product image gallery (multiple images per product)

### P1 (Important)
- [ ] Admin dashboard for product management
- [ ] Search functionality with filters (price range, size, color)
- [ ] Wishlist feature
- [ ] Email notifications (order confirmation, shipping)

### P2 (Nice to Have)
- [ ] Product reviews and ratings
- [ ] Related products recommendations
- [ ] Size guide per product
- [ ] Newsletter subscription
- [ ] Social media sharing
- [ ] Inventory management

## Next Tasks
1. Add real product images and descriptions
2. Integrate Stripe for checkout
3. Build admin panel for product CRUD
4. Add search and advanced filtering
5. Implement order tracking
