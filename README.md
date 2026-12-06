# Food Surplus Redistribution Platform

## Live Deployed URLs
- **Frontend (Vercel)**: https://food-surplus-redistribution-kfadak4be.vercel.app
- **Backend (Render)**: API endpoint deployed and accessible

## Features List
- User authentication (JWT-based login/register with access/refresh tokens)
- Listing management (create, edit, view food surplus listings)
- Claims system (receivers can claim available listings)
- Organization verification and onboarding
- Impact tracking and CO2 savings calculation
- Notification system for claims and updates
- Role-based access (donor, receiver, admin)
- Search and filtering (category, location, status)
- Pagination and caching with Redis
- Responsive UI with TailwindCSS and React

## Tech Stack
### Frontend
- **Framework**: React 18 + Vite 5
- **State Management**: TanStack React Query
- **Forms**: React Hook Form + Zod validation
- **UI Library**: Lucide icons, TailwindCSS 3
- **Maps**: Leaflet + Leaflet MarkerCluster
- **Charts**: Recharts
- **HTTP**: Axios
- **Routing**: React Router DOM

### Backend
- **Framework**: NestJS 12 (Node.js 20+)
- **Database**: PostgreSQL with Prisma ORM
- **Cache**: Redis via BullMQ
- **Authentication**: JWT with Passport
- **File Storage**: Cloudinary
- **Email**: Nodemailer
- **Validation**: Joi, Class Validator, Class Transformer
- **Testing**: Jest 30 with e2e tests

### DevOps
- **Containerization**: Docker with multi-stage builds
- **CI/CD**: Vercel (frontend), Render (backend)
- **Environment Variables**: DATABASE_URL, DIRECT_URL, JWT secrets

## Setup Instructions

### Prerequisites
- Node.js >= 20.19
- PostgreSQL database
- Redis instance
- Cloudinary account
- Google SMTP account (for emails)

### Frontend Setup
```bash
cd client
npm install
npm run dev
```
- App runs at `http://localhost:5173`
- Uses environment variables from `.env` file

### Backend Setup
```bash
cd api
npm install
npm run build
npm run start:dev
```
- API runs at `http://localhost:3000`
- Prisma schema migration required: `npx prisma migrate deploy`
- Database connection via `DATABASE_URL` environment variable

### Docker Deployment
```bash
# Build and run with Docker Compose
docker-compose up -d
```

## Screenshots
![Home Page](client/src/pages/HomePage.png)
![Listings Page](client/src/pages/ListingsPage.png)
![Claim Form](client/src/pages/CreateEditListingPage.png)
![Auth Page](client/src/pages/AuthPage.png)

## Advanced Features
- Spatial search with geocoding (latitude/longitude filtering)
- CO2 impact calculation based on food quantities
- Organization verification workflow
- Bulk claim thresholds and no-show suspension
- JWT-based secure authentication with refresh tokens
- Redis caching for improved performance
- Background job processing with BullMQ