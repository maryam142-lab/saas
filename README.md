# Multi-Tenant Stock Management SaaS (MERN)

## Architecture Overview (Phase 1)

- **Backend**: Node.js + Express + MongoDB (Mongoose)
- **Frontend**: React (Vite) + Tailwind CSS
- **Tenant isolation**: Every business-scoped model stores `tenantId`, and API routes enforce tenant filters.
- **RBAC**: User roles (`admin`, `manager`, `staff`) enforced by `authorize(...)` middleware.

## Folder Structure

```text
backend/
  config/
  controllers/
  middleware/
  models/
  routes/
  utils/
  server.js
frontend/
  components/
  pages/
  context/
  services/
  App.jsx
```

## Core Collections

1. **Users**: `name`, `email`, `password (hashed)`, `role`, `tenantId`
2. **Tenants**: `businessName`, `category`, `subscriptionPlan`, `createdAt`
3. **Products**: `name`, `sku`, `category`, `price`, `quantity`, `lowStockThreshold`, `tenantId`
4. **Sales**: `products[]`, `totalAmount`, `date`, `tenantId`

## Quick Start

### Backend

```bash
cd backend
npm install
cp .env.example .env
npm run dev
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
