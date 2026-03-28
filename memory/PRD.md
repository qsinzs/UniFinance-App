# UniFinance - Product Requirements Document

## Original Problem Statement
Build a comprehensive student budgeting app (UniFinance) for UK university students with:
- Semester-based budgeting (unique differentiator vs monthly-focused competitors)
- Loan stretch calculator to predict when money runs out
- AI Budget Coach (chat interface)
- Housemate/rent splitting tools
- Student discounts finder
- Local cost database across UK universities
- Guardian/supporter view (portal + shareable links)
- Recurring transactions
- Email notifications
- CSV export
- Exam mode (restrict non-essential spending reminders)
- Mobile responsive design
- Freemium model with premium subscription (50% off for verified students)
- Academic performance x finance correlation tracking
- Group/society budgeting tools
- Mocked Open Banking integration
- Referral programme (inviter: 1 free month, invitee: 2 for 1)
- Terms of Service (no refunds, software license only)
- Custom Price Tracker (user-defined products, venues, day-based pricing)

## User Personas
1. **Free Tier Student**: Basic budgeting, 3 budgets, 1 savings goal
2. **Premium Student (£2.49/mo)**: All features with verified .ac.uk email
3. **Premium User (£4.99/mo)**: All features without student verification
4. **Guardian**: Limited view of student finances via shareable link

## Tech Stack
- **Backend**: FastAPI, Motor (async MongoDB), PyJWT, bcrypt
- **Frontend**: React 19, Tailwind CSS, Framer Motion, Phosphor Icons
- **Database**: MongoDB
- **AI**: OpenAI GPT-5.2 via emergentintegrations
- **Auth**: JWT + Emergent Google OAuth

## Features Implemented

### Core Features (March 2026)
- [x] Email/password + Google OAuth authentication
- [x] Student email verification (.ac.uk domains)
- [x] Transaction tracking (income/expense with categories)
- [x] Budget management (monthly limits per category)
- [x] Savings goals with contributions

### UniFinance Unique Features
- [x] Semester-Based Budgeting
- [x] Loan Stretch Calculator
- [x] AI Budget Coach (Premium)
- [x] Housemate Bill Splitting
- [x] Student Discounts (Mocked UNiDAYS/StudentBeans)
- [x] Local Cost Database (UK universities)
- [x] Guardian Access (shareable links)
- [x] Recurring Transactions
- [x] Exam Mode
- [x] CSV Export (Premium)
- [x] Email Notifications (mocked)

### New Features (March 28, 2026)
- [x] Academic Tracker (exams, grades, attendance + finance correlation)
- [x] Group/Society Budgets (create groups, invite codes, shared expenses)
- [x] Open Banking (mocked TrueLayer/Plaid-style bank connection)
- [x] Referral Programme (inviter: 1 free month, invitee: 2-for-1)
- [x] Terms of Service (no refunds clause, accept flow)
- [x] Custom Price Tracker (venue/day-based price comparison)

### Mobile Responsive
- [x] Collapsible sidebar on mobile
- [x] Hamburger menu navigation
- [x] Cards stack vertically on small screens

## API Endpoints

### Auth
- POST /api/auth/register, /api/auth/login, /api/auth/logout, /api/auth/refresh
- GET /api/auth/me
- POST /api/auth/session (Google OAuth)

### Transactions & Budgets
- POST/GET /api/transactions, DELETE /api/transactions/{id}
- POST/GET /api/budgets
- POST/GET /api/recurring-transactions
- GET /api/export/transactions, /api/export/summary

### Semester & Savings
- POST/GET /api/semester-budgets, GET /api/semester-budgets/current
- POST /api/loan-stretch
- POST/GET /api/savings-goals, POST /api/savings-goals/{id}/contribute, DELETE /api/savings-goals/{id}

### Housemates & Guardian
- POST/GET /api/houses, POST /api/houses/{id}/bills, GET /api/houses/{id}/bills, POST /api/bills/{id}/pay
- POST/GET /api/guardian-links, DELETE /api/guardian-links/{id}, GET /api/guardian/view/{token}

### Academic & Groups
- POST/GET/DELETE /api/academic/records, GET /api/academic/correlation
- POST /api/groups, POST /api/groups/join, GET /api/groups, GET /api/groups/{id}, POST /api/groups/{id}/expenses

### Banking & Referral
- GET /api/banking/providers, POST /api/banking/connect, GET /api/banking/connections
- POST /api/banking/sync/{id}, DELETE /api/banking/connections/{id}
- GET /api/referral/code, POST /api/referral/apply, POST /api/referral/claim-reward, GET /api/referral/stats

### Price Tracker
- POST/GET /api/prices, GET /api/prices/products, GET /api/prices/compare/{name}, DELETE /api/prices/{id}

### Other
- GET /api/discounts, /api/discounts/categories
- GET /api/local-costs
- GET /api/alerts, POST /api/alerts/{id}/read
- POST /api/ai/insights, /api/ai/chat, GET /api/ai/chat-history
- GET /api/legal/terms, POST /api/legal/accept-terms
- GET /api/analytics/summary, /api/analytics/trends

## Mocked Features
- Student discounts (mock UNiDAYS/StudentBeans data)
- Local cost database (mock UK university data)
- Email notifications (logged to console)
- Open Banking (mock bank connections & transactions)

## Prioritized Backlog

### P0 (Critical) - COMPLETED
- [x] All core features
- [x] Academic tracking
- [x] Society budgets
- [x] Open Banking mock
- [x] Referral programme
- [x] Terms of Service
- [x] Custom Price Tracker

### P2 (Medium Priority) - Future
- [ ] Real Open Banking integration (TrueLayer/Plaid)
- [ ] Real UNiDAYS/StudentBeans API
- [ ] Receipt OCR scanning
- [ ] Refactor server.py into FastAPI routers

### P3 (Nice to Have) - Future
- [ ] Push notifications (mobile app)
- [ ] Dark mode
- [ ] Social sharing of savings milestones
