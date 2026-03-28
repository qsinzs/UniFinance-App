# StudentBudget - Product Requirements Document

## Original Problem Statement
Build a student budgeting website for UK university students with:
- Budget tracking (income vs expenses)
- Expense categorisation (food, rent, textbooks, transport, entertainment)
- Savings goals & progress tracking
- Spending insights/analytics dashboard
- Freemium model with premium subscription (cheaper for verified students)
- Authentication via email/password and Google login
- Student email verification (.ac.uk domains) for discounts
- Currency in GBP (£)
- AI-powered features for premium users

## User Personas
1. **Free Tier Student**: University student managing basic budget with limited income
2. **Premium Student**: Verified university student wanting AI insights and advanced analytics
3. **Premium User**: Any user upgrading for full features

## Core Requirements

### Authentication
- [x] Email/password registration and login with JWT
- [x] Google OAuth integration (Emergent Auth)
- [x] Session management with httpOnly cookies
- [x] Brute force protection

### Student Verification
- [x] .ac.uk email validation
- [x] Student status badge on profile
- [x] 50% discount on premium (£2.49/mo vs £4.99/mo)

### Transactions
- [x] Add income/expense transactions
- [x] Categorization (Food, Rent, Textbooks, Transport, Entertainment, Utilities, Other)
- [x] Income sources (Student Loan, Part-time Job, Grants, Allowance, Other)
- [x] Transaction history with filters
- [x] Delete transactions

### Budgets
- [x] Set monthly limits per category
- [x] Track spent vs budgeted
- [x] Visual progress bars
- [x] Over-budget warnings

### Savings Goals
- [x] Create savings goals with targets
- [x] Add contributions to goals
- [x] Progress tracking with percentages
- [x] Delete goals

### Analytics (Free)
- [x] Monthly summary (income, expenses, balance)
- [x] Category breakdown with percentages

### Premium Features
- [x] AI-powered budgeting insights using OpenAI GPT-5.2
- [x] 6-month spending trends
- [x] Advanced analytics

## What's Been Implemented (March 2026)

### Backend (FastAPI + MongoDB)
- Full JWT authentication system
- Emergent Google OAuth integration
- User management with subscription tiers
- Transaction CRUD operations
- Budget management
- Savings goals with contributions
- Analytics endpoints
- AI insights using emergentintegrations LLM

### Frontend (React + Tailwind)
- Neo-Brutalist UI design with pastel colors
- Landing page with pricing tiers
- Authentication flows (login, register, OAuth callback)
- Dashboard with bento grid layout
- Transactions page with filters
- Budgets page with progress tracking
- Savings goals page
- AI Insights page (premium gated)
- Settings with student verification & subscription management

## Tech Stack
- **Backend**: FastAPI, Motor (async MongoDB), PyJWT, bcrypt
- **Frontend**: React 19, Tailwind CSS, Framer Motion, Phosphor Icons
- **Database**: MongoDB
- **AI**: OpenAI GPT-5.2 via emergentintegrations
- **Auth**: JWT + Emergent Google OAuth

## Prioritized Backlog

### P0 (Critical) - COMPLETED
- [x] Core authentication
- [x] Transaction tracking
- [x] Budget management
- [x] Dashboard overview

### P1 (High Priority) - COMPLETED
- [x] Savings goals
- [x] Student verification
- [x] Subscription tiers
- [x] AI insights

### P2 (Medium Priority) - Future
- [ ] Email notifications for budget alerts
- [ ] Recurring transactions
- [ ] Export data to CSV
- [ ] Mobile responsive improvements
- [ ] Dark mode

### P3 (Nice to Have) - Future
- [ ] Social sharing of savings milestones
- [ ] Comparison with other students (anonymous)
- [ ] Integration with UK bank APIs
- [ ] Receipt scanning with OCR

## Next Tasks
1. Add email notifications for over-budget alerts
2. Implement recurring transactions feature
3. Add data export functionality
4. Improve mobile responsiveness
5. Add dark mode toggle
