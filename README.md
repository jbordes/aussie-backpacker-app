# Aussie Backpacker - Road Trip Sharing App

A comprehensive platform for backpackers in Australia to create, discover, and join road trips with fellow travelers.

## 🚗 Features

- **Multi-Provider Authentication**: Google, Microsoft, Apple, Facebook OAuth
- **Trip Creation & Management**: Create detailed itineraries with flexible participation
- **Real-time Communication**: Built-in chat and notifications
- **Expense Tracking**: Split costs fairly among trip participants
- **Smart Matching**: Find compatible travel companions
- **Australian-Focused**: Integrated camping sites, local APIs, and offline support

## 🛠 Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend**: Node.js, Express, Prisma ORM
- **Database**: PostgreSQL (production), SQLite (development)
- **Authentication**: NextAuth.js with multiple providers
- **Real-time**: Socket.io
- **Maps**: Mapbox GL JS
- **Automation**: n8n workflows
- **Deployment**: Vercel
- **Testing**: Jest, Playwright, Testing Library

## 🏗 Architecture

### Microservices Structure
```
├── apps/
│   ├── web/                 # Next.js frontend
│   ├── api/                 # Express API server
│   └── mobile/             # React Native (future)
├── packages/
│   ├── database/           # Prisma schema & migrations
│   ├── shared/             # Shared types & utilities
│   └── ui/                 # Reusable UI components
├── services/
│   ├── auth/               # Authentication service
│   ├── notifications/      # Notification service
│   └── payments/           # Payment processing
└── workflows/
    └── n8n/               # Automation workflows
```

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL
- Redis (for sessions)
- Mapbox API key
- OAuth provider credentials

### Installation
```bash
# Clone repository
git clone https://github.com/your-org/aussie-backpacker-app.git
cd aussie-backpacker-app

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local with your configuration

# Set up database
npx prisma migrate dev
npx prisma db seed

# Start development server
npm run dev
```

### Environment Variables
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/backpacker_db"

# Authentication
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-secret-key"

# OAuth Providers
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"
MICROSOFT_CLIENT_ID="your-microsoft-client-id"
MICROSOFT_CLIENT_SECRET="your-microsoft-client-secret"
APPLE_CLIENT_ID="your-apple-client-id"
APPLE_CLIENT_SECRET="your-apple-client-secret"
FACEBOOK_CLIENT_ID="your-facebook-client-id"
FACEBOOK_CLIENT_SECRET="your-facebook-client-secret"

# Maps & Services
MAPBOX_API_KEY="your-mapbox-key"
N8N_WEBHOOK_URL="your-n8n-webhook-url"

# Redis
REDIS_URL="redis://localhost:6379"
```

## 📋 Development Workflow

### Git Workflow
- `main` - Production branch
- `develop` - Development integration
- `feature/*` - Feature branches
- `hotfix/*` - Emergency fixes

### Code Standards
- ESLint + Prettier for formatting
- Husky for pre-commit hooks
- Conventional commits
- 80%+ test coverage requirement

### Testing Strategy
```bash
# Unit tests
npm run test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# Coverage report
npm run test:coverage
```

## 🏛 Database Schema

### Core Entities
- **Users**: Profile, preferences, authentication
- **Trips**: Itineraries, dates, participant limits
- **Participants**: Join requests, approvals, roles
- **Messages**: Real-time communication
- **Expenses**: Cost tracking and splitting
- **Reviews**: Trip and user ratings

## 🔐 Security

### Authentication & Authorization
- JWT tokens with refresh rotation
- Role-based access control (RBAC)
- Rate limiting on sensitive endpoints
- Input validation with Zod schemas
- CSRF protection
- XSS prevention

### Data Protection
- Encryption at rest and in transit
- PII data anonymization
- Australian Privacy Act compliance
- GDPR compliance for international users
- Regular security audits

## 🌏 Australian Market Compliance

### Privacy Act 1988 Compliance
- Clear privacy policy
- Consent management
- Data breach notification procedures
- User data access and deletion rights

### Local Integrations
- **Camping**: WikiCamps API, Camps Australia Wide
- **Maps**: Australian Geoscience Data Cube
- **Payments**: PayPal, Stripe (AUD support)
- **Weather**: Bureau of Meteorology API

## 📱 Mobile Strategy

### Progressive Web App (PWA)
- Offline-first architecture
- Service worker for caching
- Push notifications
- App-like experience on mobile

### Future React Native App
- Shared business logic with web
- Native mobile features
- App store distribution

## 📊 Analytics & Monitoring

### Performance Monitoring
- Vercel Analytics
- Sentry for error tracking
- Custom metrics dashboard
- Real-time performance alerts

### User Analytics
- Privacy-compliant tracking
- Conversion funnel analysis
- A/B testing framework
- User journey mapping

## 🚀 Deployment

### Vercel Configuration
- Edge functions for API routes
- Global CDN distribution
- Automatic SSL certificates
- Preview deployments for PRs

### CI/CD Pipeline
```yaml
# .github/workflows/main.yml
name: CI/CD Pipeline
on: [push, pull_request]
jobs:
  test:
    - Lint & format check
    - Unit tests
    - Integration tests
    - Security scan
  deploy:
    - Build & deploy to Vercel
    - Run E2E tests
    - Notify team
```

## 🤖 n8n Automation Workflows

### Notification Workflows
- Welcome email sequence
- Trip status updates
- Payment reminders
- Review requests

### Integration Workflows
- Weather updates for trips
- Camping site availability
- Social media sharing
- Analytics data processing

## 🛣 Roadmap

### MVP (v1.0) - 3 months
- [x] User authentication
- [x] Basic trip creation
- [x] Trip discovery & joining
- [x] Real-time messaging
- [ ] Expense tracking
- [ ] Review system

### Phase 2 (v1.1) - 6 months
- [ ] Mobile app (React Native)
- [ ] Advanced matching algorithm
- [ ] Payment integration
- [ ] Offline functionality

### Phase 3 (v2.0) - 12 months
- [ ] AI trip recommendations
- [ ] Video calling
- [ ] Marketplace for gear
- [ ] International expansion

## 🤝 Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for details on our code of conduct and development process.

## 📄 License

This project is licensed under the MIT License - see [LICENSE.md](LICENSE.md) for details.

## 📞 Support

- Email: support@aussiebackpacker.com.au
- Documentation: [docs.aussiebackpacker.com.au](https://docs.aussiebackpacker.com.au)
- Issues: [GitHub Issues](https://github.com/your-org/aussie-backpacker-app/issues)
