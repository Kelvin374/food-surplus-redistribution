# Contributions

*Note: Each team member should add an entry describing what they personally built for this capstone project. Entries should be specific and describe the features, modules, or components they developed from scratch or significantly enhanced.*

## Team Member Contributions

### Member 1 - [Name]
- **Built the core API architecture** using NestJS 12
- **Implemented authentication system** with JWT access/refresh tokens, passport strategy, and role-based access control
- **Created database schema** with Prisma ORM for PostgreSQL, including all models (User, Listing, Claim, Organization, etc.)
- **Implemented spatial search functionality** with geocoding and latitude/longitude filtering
- **Set up CI/CD pipeline** with Docker multi-stage builds and Render/Vercel deployment configuration

### Member 2 - [Name]
- **Developed the frontend client** using React 18 + Vite 5
- **Designed and implemented UI/UX** with TailwindCSS 3, creating responsive pages for Home, Listings, Claims, Auth, and Profile
- **Integrated Leaflet maps** with marker clustering for location-based viewing of food surplus listings
- **Built form components** with React Hook Form and Zod validation for listing creation/editing
- **Implemented impact tracking UI** showing CO2 savings calculations

### Member 3 - [Name]
- **Developed the claims and notifications system**
- **Implemented BullMQ background job processing** for claim notifications and expired claims cleanup
- **Created the organization verification workflow** with review and approval flow
- **Built the impact calculation engine** computing CO2 savings based on food quantities donated
- **Set up Redis caching** for improved API performance and listing data

### Member 4 - [Name]
- **Built the testing suite** with Jest 30
- **Wrote unit tests** for API guards, pipes, and validators
- **Created e2e tests** for critical user flows: registration → login → listing creation → claim
- **Implemented test coverage** for the riskiest logic (listings API pagination, auth middleware, claim processing)
- **Set up Vitest configuration** and test environment variables

---

*Total team members: 4*
*Project duration: [Course period]*
*UN Sustainable Development Goals addressed: SDG 2 (Zero Hunger), SDG 12 (Responsible Consumption and Production)*