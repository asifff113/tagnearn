# Tag&Earn - "Tag More, Earn More!"

A full-stack marketing platform connecting local users with brands, enabling monetized social media content creation.

![Tag&Earn](https://via.placeholder.com/800x400?text=Tag%26Earn+-+Tag+More,+Earn+More!)

## 🚀 Features

### For Users (Influencers)
- ✅ Register with minimum 2,000 followers requirement
- ✅ Browse and join available campaigns
- ✅ Submit posts with required hashtags
- ✅ Track earnings in real-time
- ✅ Instant payouts to bKash, Nagad, Bank, PayPal
- ✅ Dashboard with analytics

### For Businesses
- ✅ Create and manage marketing campaigns
- ✅ Set budget, payment per post, and requirements
- ✅ Review and approve user submissions
- ✅ Automated engagement tracking
- ✅ Analytics dashboard
- ✅ Multiple subscription tiers

### Platform Features
- 🔐 JWT-based authentication
- 📊 Real-time analytics
- 💰 20% commission model
- 🔔 Notification system
- 📱 Mobile-responsive design

## 🛠️ Tech Stack

- **Frontend:** Next.js 14, TypeScript, Tailwind CSS
- **Backend:** Express.js, TypeScript
- **Database:** PostgreSQL with Prisma ORM
- **Authentication:** JWT
- **State Management:** Zustand
- **UI Components:** Lucide Icons, React Hook Form

## 📁 Project Structure

```
tag-and-earn/
├── frontend/               # Next.js application
│   ├── src/
│   │   ├── app/           # App router pages
│   │   ├── components/    # React components
│   │   └── lib/           # Utilities, API, stores
│   └── package.json
├── backend/                # Express.js API server
│   ├── src/
│   │   ├── routes/        # API routes
│   │   ├── middleware/    # Auth middleware
│   │   └── lib/           # Prisma client
│   ├── prisma/
│   │   └── schema.prisma  # Database schema
│   └── package.json
├── shared/                 # Shared types
└── package.json           # Root workspace config
```

## 🚀 Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/tag-and-earn.git
   cd tag-and-earn
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Backend (.env in /backend):
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/tagandlearn?schema=public"
   JWT_SECRET="your-super-secret-jwt-key"
   JWT_REFRESH_SECRET="your-super-secret-refresh-key"
   JWT_EXPIRES_IN="7d"
   JWT_REFRESH_EXPIRES_IN="30d"
   PORT=5000
   NODE_ENV=development
   FRONTEND_URL=http://localhost:3000
   COMMISSION_RATE=0.20
   MIN_FOLLOWERS=2000
   ```

4. **Set up the database**
   ```bash
   cd backend
   npx prisma migrate dev --name init
   npx prisma generate
   ```

5. **Start development servers**
   ```bash
   # From root directory
   npm run dev
   ```

   Or run separately:
   ```bash
   # Terminal 1 - Backend
   cd backend && npm run dev
   
   # Terminal 2 - Frontend
   cd frontend && npm run dev
   ```

6. **Open the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000
   - API Health Check: http://localhost:5000/health

## 📚 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `POST /api/auth/refresh` - Refresh token

### Users
- `GET /api/users/profile` - Get user profile
- `PUT /api/users/profile` - Update profile
- `POST /api/users/social-links` - Add social link

### Campaigns
- `GET /api/campaigns` - List campaigns
- `GET /api/campaigns/:id` - Get campaign details
- `POST /api/campaigns` - Create campaign (business)
- `PUT /api/campaigns/:id` - Update campaign

### Posts
- `POST /api/posts` - Submit post
- `GET /api/posts/my-posts` - Get user's posts
- `PUT /api/posts/:id/review` - Review post (business)

### Earnings
- `GET /api/earnings` - Get earnings
- `POST /api/earnings/withdraw` - Request withdrawal
- `GET /api/earnings/withdrawals` - Get withdrawals

### Dashboard
- `GET /api/dashboard/user` - User dashboard stats
- `GET /api/dashboard/business` - Business dashboard stats

## 💼 Business Model

- **Commission:** 20% from all promotional deals
- **Subscriptions:** Premium plans for businesses
  - Free: 5 campaigns/month
  - Starter ($99/mo): Unlimited campaigns
  - Enterprise: Custom pricing

## 📊 Growth Projections

| Year | Users | Revenue |
|------|-------|---------|
| 1 | 50,000 | $50,000 |
| 2 | 500,000 | $500,000 |
| 3 | 2,000,000 | $2,000,000 |

## 🔮 Future Roadmap

- [ ] Mobile apps (iOS & Android)
- [ ] AI-powered content verification
- [ ] AI-driven user matching
- [ ] Proprietary Tag&Earn credit card
- [ ] Expanded payment options
- [ ] International expansion

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 📞 Support

- Email: support@tagandlearn.com
- Website: https://tagandlearn.com
- Community: https://community.tagandlearn.com

---

Made with ❤️ by Tag&Earn Team

**Tag More, Earn More! 🚀**
