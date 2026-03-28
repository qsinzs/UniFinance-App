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

## Competitor Analysis
- **Mint**: General budgeting, not student-focused
- **YNAB**: Monthly planning, paid, not student-friendly
- **Emma**: Subscription tracking, no semester planning
- **Our Advantage**: Student-specific features, semester-based, .ac.uk verification discounts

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

## Features Implemented (March 2026)

### Core Features
- [x] Email/password + Google OAuth authentication
- [x] Student email verification (.ac.uk domains)
- [x] Transaction tracking (income/expense with categories)
- [x] Budget management (monthly limits per category)
- [x] Savings goals with contributions

### UniFinance Unique Features
- [x] **Semester-Based Budgeting**: Plan finances around academic terms
- [x] **Loan Stretch Calculator**: Predict when money runs out based on spending
- [x] **AI Budget Coach**: Chat interface for personalized advice (Premium)
- [x] **Housemate Bill Splitting**: Create houses, add bills, split equally
- [x] **Student Discounts**: Mock database of UK student deals
- [x] **Local Cost Database**: Compare living costs across UK universities
- [x] **Guardian Access**: Create shareable links (limited/full access)
- [x] **Recurring Transactions**: Set up repeating income/expenses
- [x] **Exam Mode**: Toggle to reduce non-essential notifications
- [x] **CSV Export**: Download transactions and monthly summaries (Premium)
- [x] **Email Notifications**: Budget alerts, bill reminders (mocked)

### Mobile Responsive
- [x] Collapsible sidebar on mobile
- [x] Hamburger menu navigation
- [x] Cards stack vertically on small screens
- [x] Touch-friendly UI

## API Endpoints

### Auth
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
- POST /api/auth/session (Google OAuth)

### User
- POST /api/user/verify-student
- POST /api/user/upgrade
- POST /api/user/exam-mode
- PUT /api/user/notifications
- PUT /api/user/university

### Transactions
- POST /api/transactions
- GET /api/transactions
- DELETE /api/transactions/{id}
- POST /api/recurring-transactions
- GET /api/recurring-transactions

### Budgets
- POST /api/budgets
- GET /api/budgets

### Semester Budgets
- POST /api/semester-budgets
- GET /api/semester-budgets
- GET /api/semester-budgets/current
- POST /api/loan-stretch

### Savings Goals
- POST /api/savings-goals
- GET /api/savings-goals
- POST /api/savings-goals/{id}/contribute
- DELETE /api/savings-goals/{id}

### Housemates
- POST /api/houses
- GET /api/houses
- POST /api/houses/{id}/bills
- GET /api/houses/{id}/bills
- POST /api/bills/{id}/pay

### Guardian
- POST /api/guardian-links
- GET /api/guardian-links
- DELETE /api/guardian-links/{id}
- GET /api/guardian/view/{token} (public)

### Analytics
- GET /api/analytics/summary
- GET /api/analytics/trends (Premium)
- GET /api/analytics/academic-finance (Premium)

### AI
- POST /api/ai/insights (Premium)
- POST /api/ai/chat (Premium)
- GET /api/ai/chat-history

### Other
- GET /api/discounts
- GET /api/local-costs
- GET /api/alerts
- GET /api/export/transactions
- GET /api/export/summary

## Mocked Features
- Student discounts (mock data)
- Local cost database (mock UK university data)
- Email notifications (logged to console)
- Open Banking integration (not implemented)

## Prioritized Backlog

### P0 (Critical) - COMPLETED
- [x] Core authentication
- [x] Transaction tracking
- [x] Budget management
- [x] Semester budgeting
- [x] Mobile responsive design

### P1 (High Priority) - COMPLETED
- [x] Loan stretch calculator
- [x] AI Budget Coach
- [x] Housemate bill splitting
- [x] Guardian access
- [x] Student verification

### P2 (Medium Priority) - Future
- [ ] Real Open Banking integration (TrueLayer/Plaid)
- [ ] UNiDAYS/StudentBeans API integration
- [ ] Academic performance × finance correlation
- [ ] Group/society budgets
- [ ] Receipt OCR scanning

### P3 (Nice to Have) - Future
- [ ] Push notifications (mobile app)
- [ ] Dark mode
- [ ] Social sharing of savings milestones
- [ ] Bank API auto-categorization

## Test Credentials

### Admin Account
- Email: admin@unifinance.com
- Password: admin123
- Subscription: premium

### Test User
- Email: test@example.com
- Password: testpass123
- Subscription: free
