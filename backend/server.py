from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, BackgroundTasks
from fastapi.responses import StreamingResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import uuid
import secrets
import httpx
import csv
import io
import random
import asyncio
import resend
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta, date
from enum import Enum
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', secrets.token_hex(32))
JWT_ALGORITHM = "HS256"

# App setup
app = FastAPI(title="UniFinance API")
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# Resend email setup
resend.api_key = os.environ.get("RESEND_API_KEY", "")
SENDER_EMAIL = os.environ.get("SENDER_EMAIL", "onboarding@resend.dev")

# ==================== ENUMS ====================
class SubscriptionTier(str, Enum):
    FREE = "free"
    PREMIUM = "premium"
    STUDENT_PREMIUM = "student_premium"

class TransactionType(str, Enum):
    INCOME = "income"
    EXPENSE = "expense"

class ExpenseCategory(str, Enum):
    FOOD = "food"
    RENT = "rent"
    TEXTBOOKS = "textbooks"
    TRANSPORT = "transport"
    ENTERTAINMENT = "entertainment"
    UTILITIES = "utilities"
    GROCERIES = "groceries"
    CLOTHING = "clothing"
    HEALTH = "health"
    SUBSCRIPTIONS = "subscriptions"
    OTHER = "other"

class IncomeCategory(str, Enum):
    STUDENT_LOAN = "student_loan"
    PART_TIME_JOB = "part_time_job"
    GRANTS = "grants"
    BURSARY = "bursary"
    ALLOWANCE = "allowance"
    OTHER = "other"

class RecurrenceFrequency(str, Enum):
    DAILY = "daily"
    WEEKLY = "weekly"
    BIWEEKLY = "biweekly"
    MONTHLY = "monthly"
    TERMLY = "termly"

class AlertType(str, Enum):
    BUDGET_WARNING = "budget_warning"
    BUDGET_EXCEEDED = "budget_exceeded"
    LOAN_LOW = "loan_low"
    GOAL_REACHED = "goal_reached"
    BILL_DUE = "bill_due"

# ==================== MODELS ====================
class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    university: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    university: Optional[str] = None
    subscription_tier: str = "free"
    is_student_verified: bool = False
    student_email: Optional[str] = None
    created_at: datetime
    picture: Optional[str] = None
    exam_mode_enabled: bool = False
    notification_preferences: Optional[Dict] = None
    role: Optional[str] = None
    email_verified: bool = True
    trial_used: Optional[bool] = False
    trial_active: Optional[bool] = False
    referred_by: Optional[str] = None

class TransactionCreate(BaseModel):
    amount: float
    description: str
    transaction_type: TransactionType
    category: str
    date: Optional[datetime] = None
    is_recurring: bool = False
    recurrence_frequency: Optional[RecurrenceFrequency] = None
    recurrence_end_date: Optional[datetime] = None

class TransactionResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    transaction_id: str
    user_id: str
    amount: float
    description: str
    transaction_type: str
    category: str
    date: datetime
    created_at: datetime
    is_recurring: bool = False
    recurrence_frequency: Optional[str] = None

class BudgetCreate(BaseModel):
    category: str
    monthly_limit: float
    month: int
    year: int

class BudgetResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    budget_id: str
    user_id: str
    category: str
    monthly_limit: float
    month: int
    year: int
    spent: float = 0.0

class SavingsGoalCreate(BaseModel):
    name: str
    target_amount: float
    deadline: Optional[datetime] = None

class SavingsGoalResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    goal_id: str
    user_id: str
    name: str
    target_amount: float
    current_amount: float = 0.0
    deadline: Optional[datetime] = None
    created_at: datetime

class SavingsContribution(BaseModel):
    amount: float

class StudentVerification(BaseModel):
    student_email: str

class SubscriptionUpgrade(BaseModel):
    tier: SubscriptionTier

class AIInsightRequest(BaseModel):
    question: Optional[str] = None

# ==================== NEW MODELS ====================
class SemesterBudgetCreate(BaseModel):
    semester_name: str  # e.g., "Autumn 2025", "Spring 2026"
    start_date: datetime
    end_date: datetime
    loan_amount: float
    other_income: float = 0.0
    fixed_costs: List[Dict[str, Any]] = []  # [{name, amount, category}]
    category_limits: Dict[str, float] = {}  # {category: limit}

class SemesterBudgetResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    semester_id: str
    user_id: str
    semester_name: str
    start_date: datetime
    end_date: datetime
    loan_amount: float
    other_income: float
    total_income: float
    fixed_costs: List[Dict]
    category_limits: Dict[str, float]
    total_spent: float = 0.0
    remaining: float = 0.0
    predicted_runway_days: int = 0
    daily_budget: float = 0.0
    created_at: datetime

class LoanStretchRequest(BaseModel):
    loan_amount: float
    semester_end_date: datetime

class LoanStretchResponse(BaseModel):
    loan_amount: float
    avg_daily_spend: float
    predicted_run_out_date: Optional[datetime]
    days_remaining: int
    confidence: float
    warning_level: str  # "safe", "warning", "critical"

class HousemateCreate(BaseModel):
    name: str
    email: Optional[str] = None

class HouseCreate(BaseModel):
    name: str
    monthly_rent: float
    housemates: List[str] = []  # list of user_ids or names

class BillCreate(BaseModel):
    house_id: str
    name: str
    amount: float
    due_date: datetime
    split_equally: bool = True
    custom_splits: Optional[Dict[str, float]] = None  # {user_id: amount}

class BillResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    bill_id: str
    house_id: str
    name: str
    amount: float
    due_date: datetime
    paid_by: List[str] = []
    splits: Dict[str, float] = {}
    created_at: datetime

class AIChatMessage(BaseModel):
    message: str

class AIChatResponse(BaseModel):
    response: str
    suggestions: List[str] = []
    financial_context: Optional[Dict] = None

class StudyLogCreate(BaseModel):
    date: datetime
    hours: float
    stress_level: int  # 1-10
    notes: Optional[str] = None

class DiscountResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    merchant_id: str
    name: str
    category: str
    discount_percent: float
    description: str
    location: Optional[str] = None
    online: bool = True
    code: Optional[str] = None

class LocalCostResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    university: str
    city: str
    avg_rent: float
    avg_groceries_weekly: float
    avg_transport_monthly: float
    avg_utilities_monthly: float
    student_population: int
    cost_of_living_index: float

class GuardianLinkCreate(BaseModel):
    guardian_email: str
    access_level: str = "limited"  # "limited" or "full"

class GuardianLinkResponse(BaseModel):
    link_id: str
    share_token: str
    guardian_email: str
    access_level: str
    created_at: datetime
    expires_at: datetime

class RecurringTransactionCreate(BaseModel):
    amount: float
    description: str
    transaction_type: TransactionType
    category: str
    frequency: RecurrenceFrequency
    start_date: datetime
    end_date: Optional[datetime] = None
    next_date: Optional[datetime] = None

class NotificationPreferences(BaseModel):
    budget_alerts: bool = True
    bill_reminders: bool = True
    goal_updates: bool = True
    weekly_summary: bool = True
    loan_warnings: bool = True

class GroupBudgetCreate(BaseModel):
    name: str  # e.g., "Football Society"
    description: Optional[str] = None
    total_budget: float
    members: List[str] = []  # user_ids

# ==================== REFERRAL & ACADEMIC MODELS ====================
class ReferralCreate(BaseModel):
    referral_code: str

class AcademicRecordCreate(BaseModel):
    record_type: str  # "exam", "attendance", "grade"
    subject: str
    date: datetime
    value: Optional[float] = None  # grade percentage or attendance hours
    notes: Optional[str] = None

class BankConnectionCreate(BaseModel):
    bank_name: str
    account_type: str  # "current", "savings"

class PriceEntryCreate(BaseModel):
    product_name: str
    venue: Optional[str] = None
    price: float
    day_of_week: Optional[str] = None  # "monday", "tuesday", etc.
    notes: Optional[str] = None

class EmailVerifyRequest(BaseModel):
    email: EmailStr
    code: str

class AdminUserUpdate(BaseModel):
    subscription_tier: Optional[str] = None
    subscription_months: Optional[int] = None  # add months to sub
    is_student_verified: Optional[bool] = None

class DonationRequest(BaseModel):
    package_id: str  # "coffee", "lunch", "textbook", "custom"
    origin_url: str

class PremiumTrialRequest(BaseModel):
    pass  # No body needed

# ==================== PASSWORD HELPERS ====================
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

# ==================== JWT HELPERS ====================
def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=60),
        "type": "access"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

# ==================== AUTH HELPER ====================
async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    
    session_token = request.cookies.get("session_token")
    if not token and session_token:
        session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if session:
            expires_at = session.get("expires_at")
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at > datetime.now(timezone.utc):
                user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0, "password_hash": 0})
                if user:
                    return user
    
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0, "password_hash": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ==================== EMAIL HELPERS (RESEND) ====================
async def send_real_email(to_email: str, subject: str, html_content: str):
    """Send real email via Resend"""
    try:
        params = {
            "from": f"UniFinance <{SENDER_EMAIL}>",
            "to": [to_email],
            "subject": subject,
            "html": html_content
        }
        result = await asyncio.to_thread(resend.Emails.send, params)
        logger.info(f"Email sent to {to_email}: {result}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {str(e)}")
        return False

async def send_verification_code(email: str, code: str):
    """Send 6-digit verification code"""
    html = f"""
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 500px; margin: 0 auto; padding: 40px 20px;">
      <div style="background: #FAF9F6; border: 2px solid #0A0A0A; border-radius: 12px; padding: 32px; box-shadow: 4px 4px 0px 0px rgba(10,10,10,1);">
        <h1 style="font-size: 24px; font-weight: 800; margin: 0 0 8px 0;">UniFinance</h1>
        <p style="color: #4A4A4A; margin: 0 0 24px 0;">Verify your email to get started</p>
        <div style="background: #B4F8C8; border: 2px solid #0A0A0A; border-radius: 8px; padding: 24px; text-align: center; margin-bottom: 24px;">
          <p style="margin: 0 0 8px 0; font-size: 14px; color: #4A4A4A;">Your verification code is:</p>
          <p style="font-size: 36px; font-weight: 800; letter-spacing: 8px; margin: 0; font-family: monospace;">{code}</p>
        </div>
        <p style="color: #4A4A4A; font-size: 13px; margin: 0;">This code expires in 10 minutes. If you didn't create a UniFinance account, ignore this email.</p>
      </div>
    </div>
    """
    return await send_real_email(email, f"UniFinance: Your verification code is {code}", html)

async def send_notification_email(email: str, subject: str, body: str):
    """Send notification email via Resend"""
    html = f"""
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 500px; margin: 0 auto; padding: 20px;">
      <div style="background: #FAF9F6; border: 2px solid #0A0A0A; border-radius: 12px; padding: 24px; box-shadow: 4px 4px 0px 0px rgba(10,10,10,1);">
        <h2 style="font-size: 20px; font-weight: 800; margin: 0 0 12px 0;">UniFinance Alert</h2>
        <p style="margin: 0;">{body}</p>
      </div>
    </div>
    """
    success = await send_real_email(email, subject, html)
    if not success:
        logger.info(f"Fallback: EMAIL NOTIFICATION - To: {email}, Subject: {subject}")

async def check_and_send_budget_alerts(user_id: str):
    """Check budgets and send alerts if needed"""
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not user or not user.get("notification_preferences", {}).get("budget_alerts", True):
        return
    
    now = datetime.now(timezone.utc)
    budgets = await db.budgets.find({
        "user_id": user_id,
        "month": now.month,
        "year": now.year
    }, {"_id": 0}).to_list(100)
    
    for budget in budgets:
        start_date = datetime(now.year, now.month, 1, tzinfo=timezone.utc)
        if now.month == 12:
            end_date = datetime(now.year + 1, 1, 1, tzinfo=timezone.utc)
        else:
            end_date = datetime(now.year, now.month + 1, 1, tzinfo=timezone.utc)
        
        pipeline = [
            {"$match": {
                "user_id": user_id,
                "category": budget["category"],
                "transaction_type": "expense",
                "date": {"$gte": start_date, "$lt": end_date}
            }},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
        ]
        result = await db.transactions.aggregate(pipeline).to_list(1)
        spent = result[0]["total"] if result else 0.0
        
        percentage = (spent / budget["monthly_limit"]) * 100 if budget["monthly_limit"] > 0 else 0
        
        if percentage >= 100:
            await db.alerts.insert_one({
                "alert_id": f"alert_{uuid.uuid4().hex[:12]}",
                "user_id": user_id,
                "alert_type": "budget_exceeded",
                "category": budget["category"],
                "message": f"You've exceeded your {budget['category']} budget!",
                "created_at": datetime.now(timezone.utc),
                "read": False
            })
            await send_notification_email(
                user["email"],
                f"Budget Alert: {budget['category']} exceeded!",
                f"You've spent £{spent:.2f} on {budget['category']}, exceeding your £{budget['monthly_limit']:.2f} limit."
            )
        elif percentage >= 80:
            await db.alerts.insert_one({
                "alert_id": f"alert_{uuid.uuid4().hex[:12]}",
                "user_id": user_id,
                "alert_type": "budget_warning",
                "category": budget["category"],
                "message": f"You've used {percentage:.0f}% of your {budget['category']} budget",
                "created_at": datetime.now(timezone.utc),
                "read": False
            })

# ==================== AUTH ROUTES ====================
@api_router.post("/auth/register")
async def register(user_data: UserCreate, response: Response):
    email = user_data.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        if existing.get("email_verified", True):
            raise HTTPException(status_code=400, detail="Email already registered")
        else:
            # Unverified account exists - delete and re-register
            await db.users.delete_one({"email": email})
    
    # Generate 6-digit code
    code = f"{random.randint(100000, 999999)}"
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": email,
        "name": user_data.name,
        "university": user_data.university,
        "password_hash": hash_password(user_data.password),
        "subscription_tier": "free",
        "is_student_verified": False,
        "student_email": None,
        "picture": None,
        "exam_mode_enabled": False,
        "email_verified": False,
        "verification_code": code,
        "verification_expires": datetime.now(timezone.utc) + timedelta(minutes=10),
        "notification_preferences": {
            "budget_alerts": True,
            "bill_reminders": True,
            "goal_updates": True,
            "weekly_summary": True,
            "loan_warnings": True
        },
        "created_at": datetime.now(timezone.utc)
    }
    await db.users.insert_one(user_doc)
    
    # Send verification email
    await send_verification_code(email, code)
    
    return {"message": "Verification code sent to your email", "email": email, "requires_verification": True}

@api_router.post("/auth/verify-email")
async def verify_email(data: EmailVerifyRequest, response: Response):
    email = data.email.lower()
    user = await db.users.find_one({"email": email})
    
    if not user:
        raise HTTPException(status_code=404, detail="Account not found")
    
    if user.get("email_verified", False):
        raise HTTPException(status_code=400, detail="Email already verified")
    
    if user.get("verification_code") != data.code:
        raise HTTPException(status_code=400, detail="Invalid verification code")
    
    expires = user.get("verification_expires")
    if expires:
        if isinstance(expires, str):
            expires = datetime.fromisoformat(expires)
        if expires.tzinfo is None:
            expires = expires.replace(tzinfo=timezone.utc)
        if expires < datetime.now(timezone.utc):
            raise HTTPException(status_code=400, detail="Verification code expired. Please register again.")
    
    await db.users.update_one(
        {"email": email},
        {"$set": {"email_verified": True}, "$unset": {"verification_code": "", "verification_expires": ""}}
    )
    
    access_token = create_access_token(user["user_id"], email)
    refresh_token = create_refresh_token(user["user_id"])
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    user.pop("password_hash", None)
    user.pop("_id", None)
    user.pop("verification_code", None)
    user.pop("verification_expires", None)
    user["email_verified"] = True
    return UserResponse(**user)

@api_router.post("/auth/resend-code")
async def resend_verification_code(request: Request):
    data = await request.json()
    email = data.get("email", "").lower()
    
    user = await db.users.find_one({"email": email})
    if not user:
        raise HTTPException(status_code=404, detail="Account not found")
    
    if user.get("email_verified", False):
        raise HTTPException(status_code=400, detail="Email already verified")
    
    code = f"{random.randint(100000, 999999)}"
    await db.users.update_one(
        {"email": email},
        {"$set": {"verification_code": code, "verification_expires": datetime.now(timezone.utc) + timedelta(minutes=10)}}
    )
    
    await send_verification_code(email, code)
    return {"message": "New verification code sent"}

@api_router.post("/auth/login")
async def login(credentials: UserLogin, response: Response, request: Request):
    email = credentials.email.lower()
    identifier = f"{request.client.host}:{email}"
    
    attempts = await db.login_attempts.find_one({"identifier": identifier})
    if attempts and attempts.get("count", 0) >= 5:
        lockout_until = attempts.get("lockout_until")
        if lockout_until:
            if isinstance(lockout_until, str):
                lockout_until = datetime.fromisoformat(lockout_until)
            if lockout_until.tzinfo is None:
                lockout_until = lockout_until.replace(tzinfo=timezone.utc)
            if lockout_until > datetime.now(timezone.utc):
                raise HTTPException(status_code=429, detail="Too many failed attempts. Try again later.")
    
    user = await db.users.find_one({"email": email})
    if not user or not user.get("password_hash"):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$inc": {"count": 1}, "$set": {"lockout_until": datetime.now(timezone.utc) + timedelta(minutes=15)}},
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$inc": {"count": 1}, "$set": {"lockout_until": datetime.now(timezone.utc) + timedelta(minutes=15)}},
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check if email is verified
    if not user.get("email_verified", True):  # True default for old accounts
        raise HTTPException(status_code=403, detail="Email not verified. Check your inbox for the verification code.")
    
    await db.login_attempts.delete_one({"identifier": identifier})
    
    access_token = create_access_token(user["user_id"], email)
    refresh_token = create_refresh_token(user["user_id"])
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    user.pop("password_hash", None)
    user.pop("_id", None)
    return UserResponse(**user)

@api_router.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    response.delete_cookie("session_token", path="/")
    return {"message": "Logged out successfully"}

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return UserResponse(**user)

@api_router.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    refresh = request.cookies.get("refresh_token")
    if not refresh:
        raise HTTPException(status_code=401, detail="No refresh token")
    
    try:
        payload = jwt.decode(refresh, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        
        user = await db.users.find_one({"user_id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        access_token = create_access_token(user["user_id"], user["email"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
        
        return {"message": "Token refreshed"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

# ==================== GOOGLE OAUTH ====================
@api_router.post("/auth/session")
async def process_session(request: Request, response: Response):
    data = await request.json()
    session_id = data.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session")
        
        oauth_data = resp.json()
    
    email = oauth_data.get("email", "").lower()
    name = oauth_data.get("name", "")
    picture = oauth_data.get("picture", "")
    session_token = oauth_data.get("session_token", "")
    
    user = await db.users.find_one({"email": email}, {"_id": 0})
    
    if not user:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user_doc = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "university": None,
            "password_hash": None,
            "subscription_tier": "free",
            "is_student_verified": False,
            "student_email": None,
            "picture": picture,
            "exam_mode_enabled": False,
            "notification_preferences": {
                "budget_alerts": True,
                "bill_reminders": True,
                "goal_updates": True,
                "weekly_summary": True,
                "loan_warnings": True
            },
            "created_at": datetime.now(timezone.utc)
        }
        await db.users.insert_one(user_doc)
        user = user_doc
    else:
        if picture and user.get("picture") != picture:
            await db.users.update_one({"email": email}, {"$set": {"picture": picture}})
            user["picture"] = picture
    
    await db.user_sessions.insert_one({
        "user_id": user["user_id"],
        "session_token": session_token,
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "created_at": datetime.now(timezone.utc)
    })
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=604800,
        path="/"
    )
    
    user.pop("password_hash", None)
    user.pop("_id", None)
    return UserResponse(**user)

# ==================== USER SETTINGS ====================
@api_router.post("/user/verify-student")
async def verify_student_email(data: StudentVerification, request: Request):
    user = await get_current_user(request)
    student_email = data.student_email.lower()
    
    if not student_email.endswith(".ac.uk"):
        raise HTTPException(status_code=400, detail="Please use a valid UK university email (.ac.uk)")
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"is_student_verified": True, "student_email": student_email}}
    )
    
    updated_user = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return UserResponse(**updated_user)

@api_router.post("/user/upgrade")
async def upgrade_subscription(data: SubscriptionUpgrade, request: Request):
    user = await get_current_user(request)
    
    new_tier = data.tier.value
    if new_tier == "student_premium" and not user.get("is_student_verified"):
        raise HTTPException(status_code=400, detail="Student verification required for student premium")
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"subscription_tier": new_tier}}
    )
    
    updated_user = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return UserResponse(**updated_user)

@api_router.post("/user/exam-mode")
async def toggle_exam_mode(request: Request):
    user = await get_current_user(request)
    current = user.get("exam_mode_enabled", False)
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"exam_mode_enabled": not current}}
    )
    
    return {"exam_mode_enabled": not current}

@api_router.put("/user/notifications")
async def update_notification_preferences(prefs: NotificationPreferences, request: Request):
    user = await get_current_user(request)
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"notification_preferences": prefs.model_dump()}}
    )
    
    return {"message": "Preferences updated", "preferences": prefs.model_dump()}

@api_router.put("/user/university")
async def update_university(request: Request):
    user = await get_current_user(request)
    data = await request.json()
    university = data.get("university")
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"university": university}}
    )
    
    return {"message": "University updated", "university": university}

# ==================== TRANSACTIONS ====================
@api_router.post("/transactions", response_model=TransactionResponse)
async def create_transaction(data: TransactionCreate, request: Request, background_tasks: BackgroundTasks):
    user = await get_current_user(request)
    
    transaction_id = f"txn_{uuid.uuid4().hex[:12]}"
    transaction_date = data.date or datetime.now(timezone.utc)
    
    transaction_doc = {
        "transaction_id": transaction_id,
        "user_id": user["user_id"],
        "amount": data.amount,
        "description": data.description,
        "transaction_type": data.transaction_type.value,
        "category": data.category,
        "date": transaction_date,
        "is_recurring": data.is_recurring,
        "recurrence_frequency": data.recurrence_frequency.value if data.recurrence_frequency else None,
        "created_at": datetime.now(timezone.utc)
    }
    await db.transactions.insert_one(transaction_doc)
    
    # Check for budget alerts in background
    if data.transaction_type == TransactionType.EXPENSE:
        background_tasks.add_task(check_and_send_budget_alerts, user["user_id"])
    
    transaction_doc.pop("_id", None)
    return TransactionResponse(**transaction_doc)

@api_router.get("/transactions", response_model=List[TransactionResponse])
async def get_transactions(request: Request, limit: int = 50, offset: int = 0, category: Optional[str] = None, transaction_type: Optional[str] = None):
    user = await get_current_user(request)
    
    query = {"user_id": user["user_id"]}
    if category:
        query["category"] = category
    if transaction_type:
        query["transaction_type"] = transaction_type
    
    transactions = await db.transactions.find(query, {"_id": 0}).sort("date", -1).skip(offset).limit(limit).to_list(limit)
    
    return [TransactionResponse(**t) for t in transactions]

@api_router.delete("/transactions/{transaction_id}")
async def delete_transaction(transaction_id: str, request: Request):
    user = await get_current_user(request)
    
    result = await db.transactions.delete_one({
        "transaction_id": transaction_id,
        "user_id": user["user_id"]
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    return {"message": "Transaction deleted"}

# ==================== RECURRING TRANSACTIONS ====================
@api_router.post("/recurring-transactions")
async def create_recurring_transaction(data: RecurringTransactionCreate, request: Request):
    user = await get_current_user(request)
    
    recurring_id = f"rec_{uuid.uuid4().hex[:12]}"
    next_date = data.start_date
    
    recurring_doc = {
        "recurring_id": recurring_id,
        "user_id": user["user_id"],
        "amount": data.amount,
        "description": data.description,
        "transaction_type": data.transaction_type.value,
        "category": data.category,
        "frequency": data.frequency.value,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "next_date": next_date,
        "is_active": True,
        "created_at": datetime.now(timezone.utc)
    }
    await db.recurring_transactions.insert_one(recurring_doc)
    
    recurring_doc.pop("_id", None)
    return recurring_doc

@api_router.get("/recurring-transactions")
async def get_recurring_transactions(request: Request):
    user = await get_current_user(request)
    
    recurring = await db.recurring_transactions.find(
        {"user_id": user["user_id"], "is_active": True},
        {"_id": 0}
    ).to_list(100)
    
    return recurring

@api_router.delete("/recurring-transactions/{recurring_id}")
async def delete_recurring_transaction(recurring_id: str, request: Request):
    user = await get_current_user(request)
    
    await db.recurring_transactions.update_one(
        {"recurring_id": recurring_id, "user_id": user["user_id"]},
        {"$set": {"is_active": False}}
    )
    
    return {"message": "Recurring transaction cancelled"}

# ==================== BUDGETS ====================
@api_router.post("/budgets", response_model=BudgetResponse)
async def create_or_update_budget(data: BudgetCreate, request: Request):
    user = await get_current_user(request)
    
    existing = await db.budgets.find_one({
        "user_id": user["user_id"],
        "category": data.category,
        "month": data.month,
        "year": data.year
    })
    
    if existing:
        await db.budgets.update_one(
            {"budget_id": existing["budget_id"]},
            {"$set": {"monthly_limit": data.monthly_limit}}
        )
        budget_id = existing["budget_id"]
    else:
        budget_id = f"budget_{uuid.uuid4().hex[:12]}"
        budget_doc = {
            "budget_id": budget_id,
            "user_id": user["user_id"],
            "category": data.category,
            "monthly_limit": data.monthly_limit,
            "month": data.month,
            "year": data.year
        }
        await db.budgets.insert_one(budget_doc)
    
    start_date = datetime(data.year, data.month, 1, tzinfo=timezone.utc)
    if data.month == 12:
        end_date = datetime(data.year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end_date = datetime(data.year, data.month + 1, 1, tzinfo=timezone.utc)
    
    pipeline = [
        {"$match": {
            "user_id": user["user_id"],
            "category": data.category,
            "transaction_type": "expense",
            "date": {"$gte": start_date, "$lt": end_date}
        }},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    result = await db.transactions.aggregate(pipeline).to_list(1)
    spent = result[0]["total"] if result else 0.0
    
    budget = await db.budgets.find_one({"budget_id": budget_id}, {"_id": 0})
    budget["spent"] = spent
    
    return BudgetResponse(**budget)

@api_router.get("/budgets", response_model=List[BudgetResponse])
async def get_budgets(request: Request, month: int = None, year: int = None):
    user = await get_current_user(request)
    
    now = datetime.now(timezone.utc)
    month = month or now.month
    year = year or now.year
    
    budgets = await db.budgets.find({
        "user_id": user["user_id"],
        "month": month,
        "year": year
    }, {"_id": 0}).to_list(100)
    
    start_date = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    
    for budget in budgets:
        pipeline = [
            {"$match": {
                "user_id": user["user_id"],
                "category": budget["category"],
                "transaction_type": "expense",
                "date": {"$gte": start_date, "$lt": end_date}
            }},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
        ]
        result = await db.transactions.aggregate(pipeline).to_list(1)
        budget["spent"] = result[0]["total"] if result else 0.0
    
    return [BudgetResponse(**b) for b in budgets]

# ==================== SAVINGS GOALS ====================
@api_router.post("/savings-goals", response_model=SavingsGoalResponse)
async def create_savings_goal(data: SavingsGoalCreate, request: Request):
    user = await get_current_user(request)
    
    goal_id = f"goal_{uuid.uuid4().hex[:12]}"
    goal_doc = {
        "goal_id": goal_id,
        "user_id": user["user_id"],
        "name": data.name,
        "target_amount": data.target_amount,
        "current_amount": 0.0,
        "deadline": data.deadline,
        "created_at": datetime.now(timezone.utc)
    }
    await db.savings_goals.insert_one(goal_doc)
    
    goal_doc.pop("_id", None)
    return SavingsGoalResponse(**goal_doc)

@api_router.get("/savings-goals", response_model=List[SavingsGoalResponse])
async def get_savings_goals(request: Request):
    user = await get_current_user(request)
    
    goals = await db.savings_goals.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).to_list(100)
    
    return [SavingsGoalResponse(**g) for g in goals]

@api_router.post("/savings-goals/{goal_id}/contribute")
async def contribute_to_goal(goal_id: str, data: SavingsContribution, request: Request, background_tasks: BackgroundTasks):
    user = await get_current_user(request)
    
    goal = await db.savings_goals.find_one({
        "goal_id": goal_id,
        "user_id": user["user_id"]
    })
    
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    new_amount = goal["current_amount"] + data.amount
    await db.savings_goals.update_one(
        {"goal_id": goal_id},
        {"$set": {"current_amount": new_amount}}
    )
    
    # Check if goal reached
    if new_amount >= goal["target_amount"]:
        await db.alerts.insert_one({
            "alert_id": f"alert_{uuid.uuid4().hex[:12]}",
            "user_id": user["user_id"],
            "alert_type": "goal_reached",
            "message": f"Congratulations! You've reached your '{goal['name']}' savings goal!",
            "created_at": datetime.now(timezone.utc),
            "read": False
        })
        background_tasks.add_task(
            send_notification_email,
            user["email"],
            f"🎉 Goal Reached: {goal['name']}",
            f"You've saved £{new_amount:.2f} and reached your goal!"
        )
    
    updated_goal = await db.savings_goals.find_one({"goal_id": goal_id}, {"_id": 0})
    return SavingsGoalResponse(**updated_goal)

@api_router.delete("/savings-goals/{goal_id}")
async def delete_savings_goal(goal_id: str, request: Request):
    user = await get_current_user(request)
    
    result = await db.savings_goals.delete_one({
        "goal_id": goal_id,
        "user_id": user["user_id"]
    })
    
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    return {"message": "Goal deleted"}

# ==================== SEMESTER BUDGETS ====================
@api_router.post("/semester-budgets")
async def create_semester_budget(data: SemesterBudgetCreate, request: Request):
    user = await get_current_user(request)
    
    semester_id = f"sem_{uuid.uuid4().hex[:12]}"
    total_income = data.loan_amount + data.other_income
    fixed_costs_total = sum(c.get("amount", 0) for c in data.fixed_costs)
    
    # Calculate days in semester
    days_in_semester = (data.end_date - data.start_date).days
    daily_budget = (total_income - fixed_costs_total) / days_in_semester if days_in_semester > 0 else 0
    
    semester_doc = {
        "semester_id": semester_id,
        "user_id": user["user_id"],
        "semester_name": data.semester_name,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "loan_amount": data.loan_amount,
        "other_income": data.other_income,
        "total_income": total_income,
        "fixed_costs": data.fixed_costs,
        "category_limits": data.category_limits,
        "total_spent": 0.0,
        "remaining": total_income,
        "predicted_runway_days": days_in_semester,
        "daily_budget": daily_budget,
        "created_at": datetime.now(timezone.utc)
    }
    await db.semester_budgets.insert_one(semester_doc)
    
    semester_doc.pop("_id", None)
    return SemesterBudgetResponse(**semester_doc)

@api_router.get("/semester-budgets")
async def get_semester_budgets(request: Request):
    user = await get_current_user(request)
    
    semesters = await db.semester_budgets.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).sort("start_date", -1).to_list(10)
    
    # Calculate current spent for each
    for sem in semesters:
        pipeline = [
            {"$match": {
                "user_id": user["user_id"],
                "transaction_type": "expense",
                "date": {"$gte": sem["start_date"], "$lte": sem["end_date"]}
            }},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
        ]
        result = await db.transactions.aggregate(pipeline).to_list(1)
        sem["total_spent"] = result[0]["total"] if result else 0.0
        sem["remaining"] = sem["total_income"] - sem["total_spent"]
        
        # Recalculate runway
        now = datetime.now(timezone.utc)
        
        # Ensure dates are timezone-aware
        start_date = sem["start_date"]
        end_date = sem["end_date"]
        if start_date.tzinfo is None:
            start_date = start_date.replace(tzinfo=timezone.utc)
        if end_date.tzinfo is None:
            end_date = end_date.replace(tzinfo=timezone.utc)
        
        if now < end_date:
            days_left = (end_date - now).days
            if sem["total_spent"] > 0:
                days_since_start = (now - start_date).days or 1
                avg_daily = sem["total_spent"] / days_since_start
                if avg_daily > 0:
                    sem["predicted_runway_days"] = int(sem["remaining"] / avg_daily)
                else:
                    sem["predicted_runway_days"] = days_left
            else:
                sem["predicted_runway_days"] = days_left
    
    return [SemesterBudgetResponse(**s) for s in semesters]

@api_router.get("/semester-budgets/current")
async def get_current_semester(request: Request):
    user = await get_current_user(request)
    now = datetime.now(timezone.utc)
    
    semester = await db.semester_budgets.find_one({
        "user_id": user["user_id"],
        "start_date": {"$lte": now},
        "end_date": {"$gte": now}
    }, {"_id": 0})
    
    if not semester:
        return None
    
    # Calculate spent
    pipeline = [
        {"$match": {
            "user_id": user["user_id"],
            "transaction_type": "expense",
            "date": {"$gte": semester["start_date"], "$lte": semester["end_date"]}
        }},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    result = await db.transactions.aggregate(pipeline).to_list(1)
    semester["total_spent"] = result[0]["total"] if result else 0.0
    semester["remaining"] = semester["total_income"] - semester["total_spent"]
    
    return SemesterBudgetResponse(**semester)

# ==================== LOAN STRETCH CALCULATOR ====================
@api_router.post("/loan-stretch", response_model=LoanStretchResponse)
async def calculate_loan_stretch(data: LoanStretchRequest, request: Request):
    user = await get_current_user(request)
    
    # Get last 30 days of spending
    now = datetime.now(timezone.utc)
    start_date = now - timedelta(days=30)
    
    pipeline = [
        {"$match": {
            "user_id": user["user_id"],
            "transaction_type": "expense",
            "date": {"$gte": start_date}
        }},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    result = await db.transactions.aggregate(pipeline).to_list(1)
    total_spent_30d = result[0]["total"] if result else 0.0
    avg_daily_spend = total_spent_30d / 30 if total_spent_30d > 0 else 50.0  # Default £50/day
    
    # Calculate runway
    if avg_daily_spend > 0:
        days_remaining = int(data.loan_amount / avg_daily_spend)
        predicted_run_out = now + timedelta(days=days_remaining)
    else:
        # Ensure semester_end_date is timezone-aware
        semester_end = data.semester_end_date
        if semester_end.tzinfo is None:
            semester_end = semester_end.replace(tzinfo=timezone.utc)
        days_remaining = (semester_end - now).days
        predicted_run_out = semester_end
    
    # Determine warning level
    # Ensure semester_end_date is timezone-aware
    semester_end = data.semester_end_date
    if semester_end.tzinfo is None:
        semester_end = semester_end.replace(tzinfo=timezone.utc)
    days_to_semester_end = (semester_end - now).days
    if days_remaining >= days_to_semester_end:
        warning_level = "safe"
        confidence = 0.85
    elif days_remaining >= days_to_semester_end * 0.7:
        warning_level = "warning"
        confidence = 0.75
    else:
        warning_level = "critical"
        confidence = 0.70
    
    return LoanStretchResponse(
        loan_amount=data.loan_amount,
        avg_daily_spend=avg_daily_spend,
        predicted_run_out_date=predicted_run_out,
        days_remaining=days_remaining,
        confidence=confidence,
        warning_level=warning_level
    )

# ==================== HOUSEMATE / BILLS ====================
@api_router.post("/houses")
async def create_house(data: HouseCreate, request: Request):
    user = await get_current_user(request)
    
    house_id = f"house_{uuid.uuid4().hex[:12]}"
    house_doc = {
        "house_id": house_id,
        "owner_id": user["user_id"],
        "name": data.name,
        "monthly_rent": data.monthly_rent,
        "housemates": [user["user_id"]] + data.housemates,
        "created_at": datetime.now(timezone.utc)
    }
    await db.houses.insert_one(house_doc)
    
    house_doc.pop("_id", None)
    return house_doc

@api_router.get("/houses")
async def get_houses(request: Request):
    user = await get_current_user(request)
    
    houses = await db.houses.find({
        "$or": [
            {"owner_id": user["user_id"]},
            {"housemates": user["user_id"]}
        ]
    }, {"_id": 0}).to_list(10)
    
    return houses

@api_router.post("/houses/{house_id}/bills")
async def create_bill(house_id: str, data: BillCreate, request: Request, background_tasks: BackgroundTasks):
    user = await get_current_user(request)
    
    house = await db.houses.find_one({"house_id": house_id})
    if not house:
        raise HTTPException(status_code=404, detail="House not found")
    
    bill_id = f"bill_{uuid.uuid4().hex[:12]}"
    
    # Calculate splits
    if data.split_equally:
        num_housemates = len(house["housemates"])
        split_amount = data.amount / num_housemates if num_housemates > 0 else data.amount
        splits = {hm: split_amount for hm in house["housemates"]}
    else:
        splits = data.custom_splits or {}
    
    bill_doc = {
        "bill_id": bill_id,
        "house_id": house_id,
        "name": data.name,
        "amount": data.amount,
        "due_date": data.due_date,
        "splits": splits,
        "paid_by": [],
        "created_at": datetime.now(timezone.utc)
    }
    await db.bills.insert_one(bill_doc)
    
    # Send reminders (mock)
    for hm_id in house["housemates"]:
        hm = await db.users.find_one({"user_id": hm_id}, {"_id": 0})
        if hm:
            background_tasks.add_task(
                send_notification_email,
                hm["email"],
                f"New Bill: {data.name}",
                f"A new bill of £{splits.get(hm_id, 0):.2f} is due on {data.due_date.strftime('%d %b %Y')}"
            )
    
    bill_doc.pop("_id", None)
    return BillResponse(**bill_doc)

@api_router.get("/houses/{house_id}/bills")
async def get_house_bills(house_id: str, request: Request):
    user = await get_current_user(request)
    
    bills = await db.bills.find({"house_id": house_id}, {"_id": 0}).sort("due_date", 1).to_list(50)
    
    return [BillResponse(**b) for b in bills]

@api_router.post("/bills/{bill_id}/pay")
async def mark_bill_paid(bill_id: str, request: Request):
    user = await get_current_user(request)
    
    await db.bills.update_one(
        {"bill_id": bill_id},
        {"$addToSet": {"paid_by": user["user_id"]}}
    )
    
    return {"message": "Marked as paid"}

# ==================== ANALYTICS ====================
@api_router.get("/analytics/summary")
async def get_analytics_summary(request: Request, month: int = None, year: int = None):
    user = await get_current_user(request)
    
    now = datetime.now(timezone.utc)
    month = month or now.month
    year = year or now.year
    
    start_date = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    
    transactions = await db.transactions.find({
        "user_id": user["user_id"],
        "date": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(1000)
    
    total_income = sum(t["amount"] for t in transactions if t["transaction_type"] == "income")
    total_expenses = sum(t["amount"] for t in transactions if t["transaction_type"] == "expense")
    
    category_spending = {}
    for t in transactions:
        if t["transaction_type"] == "expense":
            cat = t["category"]
            category_spending[cat] = category_spending.get(cat, 0) + t["amount"]
    
    return {
        "month": month,
        "year": year,
        "total_income": total_income,
        "total_expenses": total_expenses,
        "balance": total_income - total_expenses,
        "category_breakdown": category_spending,
        "transaction_count": len(transactions)
    }

@api_router.get("/analytics/trends")
async def get_spending_trends(request: Request):
    user = await get_current_user(request)
    
    if user.get("subscription_tier") == "free":
        raise HTTPException(status_code=403, detail="Premium feature - upgrade to access")
    
    now = datetime.now(timezone.utc)
    trends = []
    
    for i in range(6):
        if now.month - i > 0:
            month = now.month - i
            year = now.year
        else:
            month = 12 + (now.month - i)
            year = now.year - 1
        
        start_date = datetime(year, month, 1, tzinfo=timezone.utc)
        if month == 12:
            end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        else:
            end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
        
        pipeline = [
            {"$match": {
                "user_id": user["user_id"],
                "date": {"$gte": start_date, "$lt": end_date}
            }},
            {"$group": {
                "_id": "$transaction_type",
                "total": {"$sum": "$amount"}
            }}
        ]
        
        results = await db.transactions.aggregate(pipeline).to_list(10)
        income = 0
        expenses = 0
        for r in results:
            if r["_id"] == "income":
                income = r["total"]
            elif r["_id"] == "expense":
                expenses = r["total"]
        
        trends.append({
            "month": month,
            "year": year,
            "month_name": datetime(year, month, 1).strftime("%b"),
            "income": income,
            "expenses": expenses
        })
    
    return {"trends": list(reversed(trends))}

# (Old study-logs and discounts sections removed - see enhanced versions below)

# ==================== LOCAL COST DATABASE ====================
@api_router.get("/local-costs", response_model=List[LocalCostResponse])
async def get_local_costs(request: Request, university: Optional[str] = None):
    # Mock UK university cost data
    costs = [
        {"university": "University of Brighton", "city": "Brighton", "avg_rent": 650, "avg_groceries_weekly": 45, "avg_transport_monthly": 55, "avg_utilities_monthly": 80, "student_population": 21000, "cost_of_living_index": 0.85},
        {"university": "University of Manchester", "city": "Manchester", "avg_rent": 550, "avg_groceries_weekly": 40, "avg_transport_monthly": 60, "avg_utilities_monthly": 75, "student_population": 40000, "cost_of_living_index": 0.75},
        {"university": "UCL", "city": "London", "avg_rent": 950, "avg_groceries_weekly": 55, "avg_transport_monthly": 150, "avg_utilities_monthly": 100, "student_population": 43000, "cost_of_living_index": 1.2},
        {"university": "University of Edinburgh", "city": "Edinburgh", "avg_rent": 600, "avg_groceries_weekly": 42, "avg_transport_monthly": 50, "avg_utilities_monthly": 85, "student_population": 35000, "cost_of_living_index": 0.82},
        {"university": "University of Leeds", "city": "Leeds", "avg_rent": 500, "avg_groceries_weekly": 38, "avg_transport_monthly": 45, "avg_utilities_monthly": 70, "student_population": 38000, "cost_of_living_index": 0.70},
        {"university": "University of Birmingham", "city": "Birmingham", "avg_rent": 520, "avg_groceries_weekly": 40, "avg_transport_monthly": 55, "avg_utilities_monthly": 72, "student_population": 36000, "cost_of_living_index": 0.72},
        {"university": "University of Bristol", "city": "Bristol", "avg_rent": 620, "avg_groceries_weekly": 45, "avg_transport_monthly": 50, "avg_utilities_monthly": 78, "student_population": 27000, "cost_of_living_index": 0.80},
        {"university": "University of Nottingham", "city": "Nottingham", "avg_rent": 480, "avg_groceries_weekly": 38, "avg_transport_monthly": 40, "avg_utilities_monthly": 68, "student_population": 34000, "cost_of_living_index": 0.68},
    ]
    
    if university:
        costs = [c for c in costs if university.lower() in c["university"].lower()]
    
    return [LocalCostResponse(**c) for c in costs]

# ==================== GUARDIAN ACCESS ====================
@api_router.post("/guardian-links")
async def create_guardian_link(data: GuardianLinkCreate, request: Request, background_tasks: BackgroundTasks):
    user = await get_current_user(request)
    
    link_id = f"guardian_{uuid.uuid4().hex[:12]}"
    share_token = secrets.token_urlsafe(32)
    
    link_doc = {
        "link_id": link_id,
        "user_id": user["user_id"],
        "share_token": share_token,
        "guardian_email": data.guardian_email,
        "access_level": data.access_level,
        "created_at": datetime.now(timezone.utc),
        "expires_at": datetime.now(timezone.utc) + timedelta(days=30)
    }
    await db.guardian_links.insert_one(link_doc)
    
    # Send email with link (mock)
    share_url = f"{os.environ.get('FRONTEND_URL', 'http://localhost:3000')}/guardian/{share_token}"
    background_tasks.add_task(
        send_notification_email,
        data.guardian_email,
        f"{user['name']} shared their UniFinance summary with you",
        f"View their financial summary here: {share_url}"
    )
    
    link_doc.pop("_id", None)
    return GuardianLinkResponse(**link_doc)

@api_router.get("/guardian-links")
async def get_guardian_links(request: Request):
    user = await get_current_user(request)
    
    links = await db.guardian_links.find({
        "user_id": user["user_id"]
    }, {"_id": 0}).to_list(10)
    
    return [GuardianLinkResponse(**l) for l in links]

@api_router.delete("/guardian-links/{link_id}")
async def delete_guardian_link(link_id: str, request: Request):
    user = await get_current_user(request)
    
    await db.guardian_links.delete_one({
        "link_id": link_id,
        "user_id": user["user_id"]
    })
    
    return {"message": "Link deleted"}

@api_router.get("/guardian/view/{share_token}")
async def guardian_view(share_token: str):
    """Public endpoint for guardians to view limited financial summary"""
    link = await db.guardian_links.find_one({"share_token": share_token}, {"_id": 0})
    
    if not link:
        raise HTTPException(status_code=404, detail="Link not found or expired")
    
    if link["expires_at"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=410, detail="Link has expired")
    
    user = await db.users.find_one({"user_id": link["user_id"]}, {"_id": 0, "password_hash": 0, "email": 0})
    
    # Get summary data
    now = datetime.now(timezone.utc)
    month = now.month
    year = now.year
    
    start_date = datetime(year, month, 1, tzinfo=timezone.utc)
    if month == 12:
        end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    
    pipeline = [
        {"$match": {
            "user_id": link["user_id"],
            "date": {"$gte": start_date, "$lt": end_date}
        }},
        {"$group": {
            "_id": "$transaction_type",
            "total": {"$sum": "$amount"}
        }}
    ]
    results = await db.transactions.aggregate(pipeline).to_list(10)
    
    income = 0
    expenses = 0
    for r in results:
        if r["_id"] == "income":
            income = r["total"]
        elif r["_id"] == "expense":
            expenses = r["total"]
    
    # Get savings goals progress
    goals = await db.savings_goals.find({
        "user_id": link["user_id"]
    }, {"_id": 0, "user_id": 0}).to_list(10)
    
    return {
        "student_name": user["name"],
        "access_level": link["access_level"],
        "month": month,
        "year": year,
        "total_income": income,
        "total_expenses": expenses,
        "balance": income - expenses,
        "savings_goals": goals if link["access_level"] == "full" else [],
        "message": "Limited view - detailed transactions hidden" if link["access_level"] == "limited" else None
    }

# (Old group-budgets section removed - see enhanced /groups routes below)

# ==================== ALERTS ====================
@api_router.get("/alerts")
async def get_alerts(request: Request, unread_only: bool = True):
    user = await get_current_user(request)
    
    query = {"user_id": user["user_id"]}
    if unread_only:
        query["read"] = False
    
    alerts = await db.alerts.find(query, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
    
    return alerts

@api_router.post("/alerts/{alert_id}/read")
async def mark_alert_read(alert_id: str, request: Request):
    user = await get_current_user(request)
    
    await db.alerts.update_one(
        {"alert_id": alert_id, "user_id": user["user_id"]},
        {"$set": {"read": True}}
    )
    
    return {"message": "Alert marked as read"}

# ==================== CSV EXPORT ====================
@api_router.get("/export/transactions")
async def export_transactions_csv(request: Request, start_date: Optional[str] = None, end_date: Optional[str] = None):
    user = await get_current_user(request)
    
    query = {"user_id": user["user_id"]}
    if start_date:
        query["date"] = {"$gte": datetime.fromisoformat(start_date)}
    if end_date:
        if "date" in query:
            query["date"]["$lte"] = datetime.fromisoformat(end_date)
        else:
            query["date"] = {"$lte": datetime.fromisoformat(end_date)}
    
    transactions = await db.transactions.find(query, {"_id": 0}).sort("date", -1).to_list(10000)
    
    # Create CSV
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Type", "Category", "Description", "Amount (£)"])
    
    for txn in transactions:
        writer.writerow([
            txn["date"].strftime("%Y-%m-%d"),
            txn["transaction_type"],
            txn["category"],
            txn["description"],
            f"{txn['amount']:.2f}"
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=unifinance_transactions_{datetime.now().strftime('%Y%m%d')}.csv"}
    )

@api_router.get("/export/summary")
async def export_summary_csv(request: Request):
    user = await get_current_user(request)
    
    # Get last 6 months summary
    now = datetime.now(timezone.utc)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Month", "Year", "Income (£)", "Expenses (£)", "Balance (£)"])
    
    for i in range(6):
        if now.month - i > 0:
            month = now.month - i
            year = now.year
        else:
            month = 12 + (now.month - i)
            year = now.year - 1
        
        start_date = datetime(year, month, 1, tzinfo=timezone.utc)
        if month == 12:
            end_date = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
        else:
            end_date = datetime(year, month + 1, 1, tzinfo=timezone.utc)
        
        pipeline = [
            {"$match": {
                "user_id": user["user_id"],
                "date": {"$gte": start_date, "$lt": end_date}
            }},
            {"$group": {
                "_id": "$transaction_type",
                "total": {"$sum": "$amount"}
            }}
        ]
        results = await db.transactions.aggregate(pipeline).to_list(10)
        
        income = 0
        expenses = 0
        for r in results:
            if r["_id"] == "income":
                income = r["total"]
            elif r["_id"] == "expense":
                expenses = r["total"]
        
        writer.writerow([
            datetime(year, month, 1).strftime("%B"),
            year,
            f"{income:.2f}",
            f"{expenses:.2f}",
            f"{income - expenses:.2f}"
        ])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename=unifinance_summary_{datetime.now().strftime('%Y%m%d')}.csv"}
    )

# ==================== AI INSIGHTS ====================
@api_router.post("/ai/insights")
async def get_ai_insights(data: AIInsightRequest, request: Request):
    user = await get_current_user(request)
    
    if user.get("subscription_tier") == "free":
        raise HTTPException(status_code=403, detail="Premium feature - upgrade to access AI insights")
    
    now = datetime.now(timezone.utc)
    start_date = now - timedelta(days=30)
    
    transactions = await db.transactions.find({
        "user_id": user["user_id"],
        "date": {"$gte": start_date}
    }, {"_id": 0}).to_list(100)
    
    total_income = sum(t["amount"] for t in transactions if t["transaction_type"] == "income")
    total_expenses = sum(t["amount"] for t in transactions if t["transaction_type"] == "expense")
    
    category_spending = {}
    for t in transactions:
        if t["transaction_type"] == "expense":
            cat = t["category"]
            category_spending[cat] = category_spending.get(cat, 0) + t["amount"]
    
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    # Check exam mode for personalized advice
    exam_mode = user.get("exam_mode_enabled", False)
    university = user.get("university", "university")
    
    context = f"""
    User's financial summary for the last 30 days:
    - Total Income: £{total_income:.2f}
    - Total Expenses: £{total_expenses:.2f}
    - Balance: £{total_income - total_expenses:.2f}
    - Spending by category: {category_spending}
    - University: {university}
    - Exam Mode: {"Enabled - focus on essential spending" if exam_mode else "Disabled"}
    
    The user is a UK university student trying to manage their budget.
    """
    
    question = data.question or "Give me personalized budgeting tips and insights based on my spending."
    
    chat = LlmChat(
        api_key=api_key,
        session_id=f"insights_{user['user_id']}_{uuid.uuid4().hex[:8]}",
        system_message="You are a friendly financial advisor specializing in helping UK university students manage their budgets. Provide practical, actionable advice in British English. Keep responses concise and encouraging. Consider their semester schedule, student discounts, and typical student expenses."
    ).with_model("openai", "gpt-5.2")
    
    user_message = UserMessage(text=f"{context}\n\nUser question: {question}")
    
    try:
        response = await chat.send_message(user_message)
        return {"insight": response, "context": {"income": total_income, "expenses": total_expenses, "categories": category_spending}}
    except Exception as e:
        logger.error(f"AI insight error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate insights")

@api_router.post("/ai/chat")
async def ai_budget_coach(data: AIChatMessage, request: Request):
    """AI Budget Coach - chat interface"""
    user = await get_current_user(request)
    
    if user.get("subscription_tier") == "free":
        raise HTTPException(status_code=403, detail="Premium feature")
    
    # Get financial context
    now = datetime.now(timezone.utc)
    start_date = now - timedelta(days=30)
    
    pipeline = [
        {"$match": {
            "user_id": user["user_id"],
            "date": {"$gte": start_date}
        }},
        {"$group": {
            "_id": "$transaction_type",
            "total": {"$sum": "$amount"}
        }}
    ]
    results = await db.transactions.aggregate(pipeline).to_list(10)
    
    income = 0
    expenses = 0
    for r in results:
        if r["_id"] == "income":
            income = r["total"]
        elif r["_id"] == "expense":
            expenses = r["total"]
    
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    chat = LlmChat(
        api_key=api_key,
        session_id=f"coach_{user['user_id']}",
        system_message=f"""You are a friendly AI budget coach for UK university students.
User's context: Income £{income:.2f}, Expenses £{expenses:.2f}, Balance £{income-expenses:.2f} (last 30 days).
Be helpful, encouraging, and provide actionable student-specific advice. Keep responses brief."""
    ).with_model("openai", "gpt-5.2")
    
    user_message = UserMessage(text=data.message)
    
    try:
        response = await chat.send_message(user_message)
        
        # Save to chat history
        await db.ai_chat_history.insert_one({
            "user_id": user["user_id"],
            "user_message": data.message,
            "ai_response": response,
            "timestamp": datetime.now(timezone.utc)
        })
        
        return AIChatResponse(
            response=response,
            suggestions=["How can I reduce food spending?", "Help me create a savings plan", "What's my biggest expense?"],
            financial_context={"income": income, "expenses": expenses, "balance": income - expenses}
        )
    except Exception as e:
        logger.error(f"AI chat error: {e}")
        raise HTTPException(status_code=500, detail="Failed to get response")

@api_router.get("/ai/chat-history")
async def get_chat_history(request: Request, limit: int = 20):
    user = await get_current_user(request)
    
    history = await db.ai_chat_history.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).sort("timestamp", -1).limit(limit).to_list(limit)
    
    return list(reversed(history))

# ==================== HEALTH CHECK ====================
@api_router.get("/")
async def root():
    return {"message": "UniFinance API", "status": "healthy", "version": "3.0"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy"}

# ==================== REFERRAL SYSTEM ====================
@api_router.get("/referral/code")
async def get_referral_code(request: Request):
    user = await get_current_user(request)
    
    # Check if user has a referral code
    existing = await db.referral_codes.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if existing:
        return existing
    
    # Generate new referral code
    code = f"UNI{user['user_id'][-6:].upper()}{secrets.token_hex(2).upper()}"
    referral_doc = {
        "referral_id": f"ref_{uuid.uuid4().hex[:12]}",
        "user_id": user["user_id"],
        "referral_code": code,
        "uses": 0,
        "rewards_earned": 0,
        "created_at": datetime.now(timezone.utc)
    }
    await db.referral_codes.insert_one(referral_doc)
    referral_doc.pop("_id", None)
    return referral_doc

@api_router.post("/referral/apply")
async def apply_referral_code(data: ReferralCreate, request: Request, background_tasks: BackgroundTasks):
    user = await get_current_user(request)
    
    # Check if user already used a referral
    if user.get("referred_by"):
        raise HTTPException(status_code=400, detail="You've already used a referral code")
    
    # Find referral code
    referral = await db.referral_codes.find_one({"referral_code": data.referral_code.upper()})
    if not referral:
        raise HTTPException(status_code=404, detail="Invalid referral code")
    
    # Can't use own code
    if referral["user_id"] == user["user_id"]:
        raise HTTPException(status_code=400, detail="You can't use your own referral code")
    
    # Apply referral - invitee gets 2 months for price of 1 (stored as credit)
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {
            "referred_by": referral["user_id"],
            "referral_credit_months": 1,  # 1 free month (2 for 1)
            "referral_applied_at": datetime.now(timezone.utc)
        }}
    )
    
    # Update referral stats
    await db.referral_codes.update_one(
        {"referral_code": data.referral_code.upper()},
        {"$inc": {"uses": 1}}
    )
    
    # Notify inviter about the referral
    inviter = await db.users.find_one({"user_id": referral["user_id"]}, {"_id": 0})
    if inviter:
        background_tasks.add_task(
            send_notification_email,
            inviter["email"],
            "Someone used your referral code!",
            f"{user['name']} signed up using your referral code. You'll get 1 free month when they subscribe to Student Premium!"
        )
    
    return {"message": "Referral code applied! You'll get 2 months for the price of 1 when you subscribe.", "credit_months": 1}

@api_router.post("/referral/claim-reward")
async def claim_referral_reward(request: Request):
    """Called when invitee subscribes to student premium - gives inviter 1 free month"""
    user = await get_current_user(request)
    
    if not user.get("referred_by"):
        raise HTTPException(status_code=400, detail="No referral to claim")
    
    # Check if invitee has student premium subscription
    if user.get("subscription_tier") != "student_premium":
        raise HTTPException(status_code=400, detail="Invitee must have student premium subscription")
    
    # Check if reward already claimed
    existing_reward = await db.referral_rewards.find_one({
        "invitee_id": user["user_id"],
        "claimed": True
    })
    if existing_reward:
        raise HTTPException(status_code=400, detail="Reward already claimed")
    
    # Give inviter 1 free month
    inviter_id = user["referred_by"]
    await db.users.update_one(
        {"user_id": inviter_id},
        {"$inc": {"referral_free_months": 1}}
    )
    
    # Update referral code stats
    await db.referral_codes.update_one(
        {"user_id": inviter_id},
        {"$inc": {"rewards_earned": 1}}
    )
    
    # Record the reward
    await db.referral_rewards.insert_one({
        "reward_id": f"reward_{uuid.uuid4().hex[:12]}",
        "inviter_id": inviter_id,
        "invitee_id": user["user_id"],
        "claimed": True,
        "claimed_at": datetime.now(timezone.utc)
    })
    
    return {"message": "Referral reward claimed! Inviter gets 1 free month."}

@api_router.get("/referral/stats")
async def get_referral_stats(request: Request):
    user = await get_current_user(request)
    
    referral = await db.referral_codes.find_one({"user_id": user["user_id"]}, {"_id": 0})
    if not referral:
        return {"referral_code": None, "uses": 0, "rewards_earned": 0, "free_months": 0}
    
    free_months = user.get("referral_free_months", 0)
    
    return {
        "referral_code": referral["referral_code"],
        "uses": referral["uses"],
        "rewards_earned": referral["rewards_earned"],
        "free_months": free_months
    }

# ==================== OPEN BANKING (MOCK) ====================
@api_router.get("/banking/providers")
async def get_banking_providers():
    """Get list of supported banks (mock)"""
    providers = [
        {"id": "barclays", "name": "Barclays", "logo": "🏦", "supported": True},
        {"id": "hsbc", "name": "HSBC", "logo": "🏦", "supported": True},
        {"id": "lloyds", "name": "Lloyds Bank", "logo": "🏦", "supported": True},
        {"id": "natwest", "name": "NatWest", "logo": "🏦", "supported": True},
        {"id": "santander", "name": "Santander", "logo": "🏦", "supported": True},
        {"id": "monzo", "name": "Monzo", "logo": "💳", "supported": True},
        {"id": "starling", "name": "Starling Bank", "logo": "💳", "supported": True},
        {"id": "revolut", "name": "Revolut", "logo": "💳", "supported": True},
        {"id": "tsb", "name": "TSB", "logo": "🏦", "supported": True},
        {"id": "nationwide", "name": "Nationwide", "logo": "🏦", "supported": True},
    ]
    return providers

@api_router.post("/banking/connect")
async def connect_bank(data: BankConnectionCreate, request: Request):
    """Mock bank connection - simulates TrueLayer/Plaid flow"""
    user = await get_current_user(request)
    
    connection_id = f"bank_{uuid.uuid4().hex[:12]}"
    
    # Generate mock account data
    account_number = f"****{secrets.randbelow(9000) + 1000}"
    balance = round(500 + secrets.randbelow(2000) + secrets.randbelow(100) / 100, 2)
    
    connection_doc = {
        "connection_id": connection_id,
        "user_id": user["user_id"],
        "bank_name": data.bank_name,
        "account_type": data.account_type,
        "account_number": account_number,
        "balance": balance,
        "last_synced": datetime.now(timezone.utc),
        "status": "connected",
        "created_at": datetime.now(timezone.utc)
    }
    await db.bank_connections.insert_one(connection_doc)
    
    # Generate some mock transactions
    import random
    categories = ["food", "transport", "entertainment", "groceries", "subscriptions"]
    descriptions = {
        "food": ["Nando's", "McDonald's", "Tesco Meal Deal", "Costa Coffee", "Domino's Pizza"],
        "transport": ["Uber", "Bus Pass", "Train Ticket", "Lime Scooter"],
        "entertainment": ["Netflix", "Spotify", "Cinema", "Gaming"],
        "groceries": ["Tesco", "Sainsbury's", "Aldi", "Lidl", "Co-op"],
        "subscriptions": ["Amazon Prime Student", "Apple Music", "Gym Membership"]
    }
    
    for i in range(10):
        cat = random.choice(categories)
        desc = random.choice(descriptions[cat])
        amount = round(random.uniform(2, 50), 2)
        days_ago = random.randint(1, 30)
        
        await db.transactions.insert_one({
            "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
            "user_id": user["user_id"],
            "amount": amount,
            "description": desc,
            "transaction_type": "expense",
            "category": cat,
            "date": datetime.now(timezone.utc) - timedelta(days=days_ago),
            "is_recurring": False,
            "source": "bank_import",
            "bank_connection_id": connection_id,
            "created_at": datetime.now(timezone.utc)
        })
    
    connection_doc.pop("_id", None)
    return {"message": "Bank connected successfully!", "connection": connection_doc, "transactions_imported": 10}

@api_router.get("/banking/connections")
async def get_bank_connections(request: Request):
    user = await get_current_user(request)
    
    connections = await db.bank_connections.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).to_list(10)
    
    return connections

@api_router.post("/banking/sync/{connection_id}")
async def sync_bank_transactions(connection_id: str, request: Request):
    """Mock sync - generates a few new transactions"""
    user = await get_current_user(request)
    
    connection = await db.bank_connections.find_one({
        "connection_id": connection_id,
        "user_id": user["user_id"]
    })
    
    if not connection:
        raise HTTPException(status_code=404, detail="Bank connection not found")
    
    import random
    categories = ["food", "transport", "groceries"]
    new_txns = random.randint(1, 3)
    
    for i in range(new_txns):
        cat = random.choice(categories)
        amount = round(random.uniform(2, 30), 2)
        
        await db.transactions.insert_one({
            "transaction_id": f"txn_{uuid.uuid4().hex[:12]}",
            "user_id": user["user_id"],
            "amount": amount,
            "description": f"Bank Import - {cat.title()}",
            "transaction_type": "expense",
            "category": cat,
            "date": datetime.now(timezone.utc),
            "is_recurring": False,
            "source": "bank_import",
            "bank_connection_id": connection_id,
            "created_at": datetime.now(timezone.utc)
        })
    
    # Update last synced
    await db.bank_connections.update_one(
        {"connection_id": connection_id},
        {"$set": {"last_synced": datetime.now(timezone.utc)}}
    )
    
    return {"message": f"Synced {new_txns} new transactions"}

@api_router.delete("/banking/connections/{connection_id}")
async def disconnect_bank(connection_id: str, request: Request):
    user = await get_current_user(request)
    
    await db.bank_connections.delete_one({
        "connection_id": connection_id,
        "user_id": user["user_id"]
    })
    
    return {"message": "Bank disconnected"}

# ==================== ACADEMIC TRACKING ====================
@api_router.post("/academic/records")
async def create_academic_record(data: AcademicRecordCreate, request: Request):
    user = await get_current_user(request)
    
    record_id = f"acad_{uuid.uuid4().hex[:12]}"
    record_doc = {
        "record_id": record_id,
        "user_id": user["user_id"],
        "record_type": data.record_type,
        "subject": data.subject,
        "date": data.date,
        "value": data.value,
        "notes": data.notes,
        "created_at": datetime.now(timezone.utc)
    }
    await db.academic_records.insert_one(record_doc)
    
    record_doc.pop("_id", None)
    return record_doc

@api_router.get("/academic/records")
async def get_academic_records(request: Request, record_type: Optional[str] = None):
    user = await get_current_user(request)
    
    query = {"user_id": user["user_id"]}
    if record_type:
        query["record_type"] = record_type
    
    records = await db.academic_records.find(query, {"_id": 0}).sort("date", -1).to_list(100)
    return records

@api_router.delete("/academic/records/{record_id}")
async def delete_academic_record(record_id: str, request: Request):
    user = await get_current_user(request)
    
    await db.academic_records.delete_one({
        "record_id": record_id,
        "user_id": user["user_id"]
    })
    
    return {"message": "Record deleted"}

@api_router.get("/academic/correlation")
async def get_academic_finance_correlation(request: Request):
    """Correlate academic performance with spending patterns"""
    user = await get_current_user(request)
    
    if user.get("subscription_tier") == "free":
        raise HTTPException(status_code=403, detail="Premium feature")
    
    # Get academic records
    records = await db.academic_records.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).sort("date", -1).to_list(100)
    
    # Get transactions
    now = datetime.now(timezone.utc)
    start_date = now - timedelta(days=90)
    
    transactions = await db.transactions.find({
        "user_id": user["user_id"],
        "transaction_type": "expense",
        "date": {"$gte": start_date}
    }, {"_id": 0}).to_list(500)
    
    # Group by week for correlation
    weekly_data = {}
    
    for txn in transactions:
        week_key = txn["date"].strftime("%Y-W%W")
        if week_key not in weekly_data:
            weekly_data[week_key] = {"spending": 0, "exams": 0, "grades": [], "attendance": 0}
        weekly_data[week_key]["spending"] += txn["amount"]
    
    for record in records:
        week_key = record["date"].strftime("%Y-W%W")
        if week_key not in weekly_data:
            weekly_data[week_key] = {"spending": 0, "exams": 0, "grades": [], "attendance": 0}
        
        if record["record_type"] == "exam":
            weekly_data[week_key]["exams"] += 1
            if record.get("value"):
                weekly_data[week_key]["grades"].append(record["value"])
        elif record["record_type"] == "attendance":
            weekly_data[week_key]["attendance"] += record.get("value", 0)
    
    # Calculate averages
    for week in weekly_data:
        grades = weekly_data[week]["grades"]
        weekly_data[week]["avg_grade"] = sum(grades) / len(grades) if grades else None
        del weekly_data[week]["grades"]
    
    # Generate insights
    insights = []
    
    # Find exam weeks vs spending
    exam_weeks = [w for w, d in weekly_data.items() if d["exams"] > 0]
    non_exam_weeks = [w for w, d in weekly_data.items() if d["exams"] == 0]
    
    if exam_weeks and non_exam_weeks:
        exam_avg = sum(weekly_data[w]["spending"] for w in exam_weeks) / len(exam_weeks)
        non_exam_avg = sum(weekly_data[w]["spending"] for w in non_exam_weeks) / len(non_exam_weeks)
        
        if exam_avg > non_exam_avg * 1.2:
            insights.append("You tend to spend 20%+ more during exam weeks - consider meal prepping before exams")
        elif exam_avg < non_exam_avg * 0.8:
            insights.append("Great job! You spend less during exam weeks, staying focused")
    
    # Check attendance vs spending
    high_attendance = [w for w, d in weekly_data.items() if d["attendance"] >= 15]
    low_attendance = [w for w, d in weekly_data.items() if 0 < d["attendance"] < 10]
    
    if high_attendance and low_attendance:
        high_spend = sum(weekly_data[w]["spending"] for w in high_attendance) / len(high_attendance)
        low_spend = sum(weekly_data[w]["spending"] for w in low_attendance) / len(low_attendance)
        
        if low_spend > high_spend * 1.3:
            insights.append("Weeks with lower attendance correlate with higher spending - stay engaged!")
    
    return {
        "weekly_data": [{"week": k, **v} for k, v in sorted(weekly_data.items())],
        "insights": insights if insights else ["Keep tracking to see patterns between your academics and spending!"],
        "total_exams": sum(1 for r in records if r["record_type"] == "exam"),
        "avg_grade": sum(r["value"] for r in records if r["record_type"] == "exam" and r.get("value")) / max(1, sum(1 for r in records if r["record_type"] == "exam" and r.get("value"))) if any(r["record_type"] == "exam" and r.get("value") for r in records) else None,
        "total_attendance_hours": sum(r.get("value", 0) for r in records if r["record_type"] == "attendance")
    }

# ==================== ENHANCED DISCOUNTS (UNiDAYS/StudentBeans Style) ====================
@api_router.get("/discounts")
async def get_student_discounts(request: Request, category: Optional[str] = None, online_only: bool = False):
    user = await get_current_user(request)
    
    # Enhanced mock discount data (UNiDAYS/StudentBeans style)
    discounts = [
        # Subscriptions
        {"merchant_id": "d1", "name": "Amazon Prime Student", "category": "subscriptions", "discount_percent": 50, "description": "6-month free trial + 50% off Prime membership", "online": True, "code": "STUDENT50", "provider": "UNiDAYS", "verified": True, "expires": "2026-12-31"},
        {"merchant_id": "d2", "name": "Spotify Premium", "category": "subscriptions", "discount_percent": 50, "description": "Student Premium at £5.99/mo includes Hulu", "online": True, "provider": "Direct", "verified": True},
        {"merchant_id": "d3", "name": "Apple Music", "category": "subscriptions", "discount_percent": 50, "description": "£5.99/mo for students, includes Apple TV+", "online": True, "provider": "UNiDAYS", "verified": True},
        {"merchant_id": "d4", "name": "YouTube Premium", "category": "subscriptions", "discount_percent": 40, "description": "£7.99/mo student rate", "online": True, "provider": "Direct", "verified": True},
        {"merchant_id": "d5", "name": "Adobe Creative Cloud", "category": "subscriptions", "discount_percent": 60, "description": "All apps for £16.24/mo", "online": True, "provider": "Direct", "verified": True},
        
        # Fashion
        {"merchant_id": "d6", "name": "ASOS", "category": "clothing", "discount_percent": 10, "description": "10% off everything with UNiDAYS", "online": True, "provider": "UNiDAYS", "verified": True},
        {"merchant_id": "d7", "name": "Boohoo", "category": "clothing", "discount_percent": 55, "description": "55% off with StudentBeans", "online": True, "code": "STUDENT55", "provider": "StudentBeans", "verified": True},
        {"merchant_id": "d8", "name": "PrettyLittleThing", "category": "clothing", "discount_percent": 55, "description": "Up to 55% student discount", "online": True, "provider": "StudentBeans", "verified": True},
        {"merchant_id": "d9", "name": "Nike", "category": "clothing", "discount_percent": 10, "description": "10% off full price items", "online": True, "provider": "UNiDAYS", "verified": True},
        {"merchant_id": "d10", "name": "Adidas", "category": "clothing", "discount_percent": 20, "description": "20% off online orders", "online": True, "provider": "UNiDAYS", "verified": True},
        
        # Food & Drink
        {"merchant_id": "d11", "name": "McDonald's", "category": "food", "discount_percent": 0, "description": "Free cheeseburger or McFlurry with any meal", "online": False, "location": "Any UK store", "provider": "Student App", "verified": True},
        {"merchant_id": "d12", "name": "Nando's", "category": "food", "discount_percent": 20, "description": "20% off main meals Mon-Thu", "online": False, "provider": "NUS/TOTUM", "verified": True},
        {"merchant_id": "d13", "name": "Pizza Hut", "category": "food", "discount_percent": 25, "description": "25% off when you spend £25+", "online": True, "code": "STUDENT25", "provider": "StudentBeans", "verified": True},
        {"merchant_id": "d14", "name": "Domino's", "category": "food", "discount_percent": 35, "description": "35% off when you spend £25+", "online": True, "provider": "UNiDAYS", "verified": True},
        {"merchant_id": "d15", "name": "Greggs", "category": "food", "discount_percent": 10, "description": "10% off with app", "online": False, "provider": "Greggs App", "verified": True},
        
        # Entertainment
        {"merchant_id": "d16", "name": "Cineworld", "category": "entertainment", "discount_percent": 25, "description": "25% off tickets any day", "online": True, "provider": "NUS/TOTUM", "verified": True},
        {"merchant_id": "d17", "name": "Odeon", "category": "entertainment", "discount_percent": 25, "description": "Student tickets from £7", "online": True, "provider": "Direct", "verified": True},
        {"merchant_id": "d18", "name": "Vue", "category": "entertainment", "discount_percent": 25, "description": "Super Saver tickets for students", "online": True, "provider": "Direct", "verified": True},
        {"merchant_id": "d19", "name": "Thorpe Park", "category": "entertainment", "discount_percent": 40, "description": "40% off entry", "online": True, "provider": "UNiDAYS", "verified": True},
        
        # Tech
        {"merchant_id": "d20", "name": "Apple", "category": "tech", "discount_percent": 10, "description": "Education pricing on Mac & iPad", "online": True, "provider": "Direct", "verified": True},
        {"merchant_id": "d21", "name": "Microsoft Office 365", "category": "tech", "discount_percent": 100, "description": "Free with student email", "online": True, "provider": "Direct", "verified": True},
        {"merchant_id": "d22", "name": "Samsung", "category": "tech", "discount_percent": 15, "description": "15% off phones & tablets", "online": True, "provider": "UNiDAYS", "verified": True},
        
        # Groceries
        {"merchant_id": "d23", "name": "Co-op", "category": "groceries", "discount_percent": 10, "description": "10% off with NUS card", "online": False, "provider": "NUS/TOTUM", "verified": True},
        {"merchant_id": "d24", "name": "Uber Eats", "category": "food", "discount_percent": 20, "description": "20% off first 5 orders", "online": True, "code": "STUDENT20", "provider": "UNiDAYS", "verified": True},
        
        # Health & Fitness
        {"merchant_id": "d25", "name": "The Gym Group", "category": "health", "discount_percent": 20, "description": "Student membership from £14.99/mo", "online": True, "provider": "Direct", "verified": True},
        {"merchant_id": "d26", "name": "PureGym", "category": "health", "discount_percent": 15, "description": "Student discount on memberships", "online": True, "provider": "Direct", "verified": True},
        {"merchant_id": "d27", "name": "Boots", "category": "health", "discount_percent": 10, "description": "10% off selected items", "online": True, "provider": "NUS/TOTUM", "verified": True},
        
        # Travel
        {"merchant_id": "d28", "name": "16-25 Railcard", "category": "transport", "discount_percent": 33, "description": "1/3 off rail fares for £30/year", "online": True, "provider": "Direct", "verified": True},
        {"merchant_id": "d29", "name": "National Express", "category": "transport", "discount_percent": 30, "description": "Up to 30% off coach travel", "online": True, "provider": "NUS/TOTUM", "verified": True},
        {"merchant_id": "d30", "name": "Megabus", "category": "transport", "discount_percent": 10, "description": "10% off bookings", "online": True, "provider": "StudentBeans", "verified": True},
    ]
    
    if category:
        discounts = [d for d in discounts if d["category"] == category]
    if online_only:
        discounts = [d for d in discounts if d["online"]]
    
    return discounts

@api_router.get("/discounts/categories")
async def get_discount_categories():
    return [
        {"id": "subscriptions", "name": "Subscriptions", "icon": "📱"},
        {"id": "clothing", "name": "Fashion", "icon": "👕"},
        {"id": "food", "name": "Food & Drink", "icon": "🍔"},
        {"id": "entertainment", "name": "Entertainment", "icon": "🎬"},
        {"id": "tech", "name": "Tech", "icon": "💻"},
        {"id": "groceries", "name": "Groceries", "icon": "🛒"},
        {"id": "health", "name": "Health & Fitness", "icon": "💪"},
        {"id": "transport", "name": "Travel", "icon": "🚂"},
    ]

# ==================== GROUP/SOCIETY BUDGETS ====================
@api_router.post("/groups")
async def create_group_budget(data: GroupBudgetCreate, request: Request):
    user = await get_current_user(request)
    
    if user.get("subscription_tier") == "free":
        raise HTTPException(status_code=403, detail="Premium feature")
    
    group_id = f"group_{uuid.uuid4().hex[:12]}"
    invite_code = f"GRP{secrets.token_hex(4).upper()}"
    
    group_doc = {
        "group_id": group_id,
        "owner_id": user["user_id"],
        "name": data.name,
        "description": data.description,
        "total_budget": data.total_budget,
        "spent": 0.0,
        "members": [{"user_id": user["user_id"], "name": user["name"], "role": "admin"}],
        "invite_code": invite_code,
        "created_at": datetime.now(timezone.utc)
    }
    await db.group_budgets.insert_one(group_doc)
    
    group_doc.pop("_id", None)
    return group_doc

@api_router.post("/groups/join")
async def join_group(request: Request):
    user = await get_current_user(request)
    data = await request.json()
    invite_code = data.get("invite_code", "").upper()
    
    group = await db.group_budgets.find_one({"invite_code": invite_code})
    if not group:
        raise HTTPException(status_code=404, detail="Invalid invite code")
    
    # Check if already member
    if any(m["user_id"] == user["user_id"] for m in group["members"]):
        raise HTTPException(status_code=400, detail="Already a member")
    
    # Add member
    await db.group_budgets.update_one(
        {"group_id": group["group_id"]},
        {"$push": {"members": {"user_id": user["user_id"], "name": user["name"], "role": "member"}}}
    )
    
    return {"message": f"Joined {group['name']}!", "group_id": group["group_id"]}

@api_router.get("/groups")
async def get_groups(request: Request):
    user = await get_current_user(request)
    
    groups = await db.group_budgets.find(
        {"members.user_id": user["user_id"]},
        {"_id": 0}
    ).to_list(20)
    
    return groups

@api_router.get("/groups/{group_id}")
async def get_group(group_id: str, request: Request):
    user = await get_current_user(request)
    
    group = await db.group_budgets.find_one({"group_id": group_id}, {"_id": 0})
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    
    if not any(m["user_id"] == user["user_id"] for m in group["members"]):
        raise HTTPException(status_code=403, detail="Not a member")
    
    # Get expenses
    expenses = await db.group_expenses.find(
        {"group_id": group_id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    group["expenses"] = expenses
    return group

@api_router.post("/groups/{group_id}/expenses")
async def add_group_expense(group_id: str, request: Request):
    user = await get_current_user(request)
    data = await request.json()
    
    group = await db.group_budgets.find_one({"group_id": group_id})
    if not group:
        raise HTTPException(status_code=404, detail="Group not found")
    
    if not any(m["user_id"] == user["user_id"] for m in group["members"]):
        raise HTTPException(status_code=403, detail="Not a member")
    
    expense_id = f"gexp_{uuid.uuid4().hex[:12]}"
    expense_doc = {
        "expense_id": expense_id,
        "group_id": group_id,
        "added_by": user["user_id"],
        "added_by_name": user["name"],
        "amount": data["amount"],
        "description": data["description"],
        "category": data.get("category", "other"),
        "created_at": datetime.now(timezone.utc)
    }
    await db.group_expenses.insert_one(expense_doc)
    
    # Update group spent
    await db.group_budgets.update_one(
        {"group_id": group_id},
        {"$inc": {"spent": data["amount"]}}
    )
    
    expense_doc.pop("_id", None)
    return expense_doc

# ==================== CUSTOM PRICE TRACKER ====================
@api_router.post("/prices")
async def create_price_entry(data: PriceEntryCreate, request: Request):
    user = await get_current_user(request)
    
    entry_id = f"price_{uuid.uuid4().hex[:12]}"
    entry_doc = {
        "entry_id": entry_id,
        "user_id": user["user_id"],
        "product_name": data.product_name,
        "venue": data.venue,
        "price": data.price,
        "day_of_week": data.day_of_week,
        "notes": data.notes,
        "created_at": datetime.now(timezone.utc)
    }
    await db.price_entries.insert_one(entry_doc)
    entry_doc.pop("_id", None)
    return entry_doc

@api_router.get("/prices")
async def get_price_entries(request: Request, product_name: Optional[str] = None):
    user = await get_current_user(request)
    
    query = {"user_id": user["user_id"]}
    if product_name:
        query["product_name"] = {"$regex": product_name, "$options": "i"}
    
    entries = await db.price_entries.find(query, {"_id": 0}).sort("created_at", -1).to_list(200)
    return entries

@api_router.get("/prices/products")
async def get_tracked_products(request: Request):
    """Get unique product names with their price ranges"""
    user = await get_current_user(request)
    
    pipeline = [
        {"$match": {"user_id": user["user_id"]}},
        {"$group": {
            "_id": "$product_name",
            "min_price": {"$min": "$price"},
            "max_price": {"$max": "$price"},
            "avg_price": {"$avg": "$price"},
            "entry_count": {"$sum": 1},
            "venues": {"$addToSet": "$venue"},
            "latest": {"$max": "$created_at"}
        }},
        {"$sort": {"latest": -1}}
    ]
    results = await db.price_entries.aggregate(pipeline).to_list(100)
    
    return [{
        "product_name": r["_id"],
        "min_price": round(r["min_price"], 2),
        "max_price": round(r["max_price"], 2),
        "avg_price": round(r["avg_price"], 2),
        "entry_count": r["entry_count"],
        "venues": [v for v in r["venues"] if v],
        "savings_potential": round(r["max_price"] - r["min_price"], 2)
    } for r in results]

@api_router.get("/prices/compare/{product_name}")
async def compare_prices(product_name: str, request: Request):
    """Compare prices for a product across venues and days"""
    user = await get_current_user(request)
    
    entries = await db.price_entries.find({
        "user_id": user["user_id"],
        "product_name": {"$regex": f"^{product_name}$", "$options": "i"}
    }, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Group by venue
    by_venue = {}
    for e in entries:
        venue = e.get("venue") or "Unknown"
        if venue not in by_venue:
            by_venue[venue] = []
        by_venue[venue].append(e)
    
    # Group by day
    by_day = {}
    for e in entries:
        day = e.get("day_of_week") or "unspecified"
        if day not in by_day:
            by_day[day] = []
        by_day[day].append(e["price"])
    
    day_averages = {d: round(sum(prices) / len(prices), 2) for d, prices in by_day.items()}
    cheapest_day = min(day_averages, key=day_averages.get) if day_averages else None
    cheapest_venue = min(by_venue, key=lambda v: sum(e["price"] for e in by_venue[v]) / len(by_venue[v])) if by_venue else None
    
    return {
        "product_name": product_name,
        "total_entries": len(entries),
        "by_venue": {v: {"entries": len(es), "avg_price": round(sum(e["price"] for e in es) / len(es), 2)} for v, es in by_venue.items()},
        "by_day": day_averages,
        "cheapest_day": cheapest_day,
        "cheapest_venue": cheapest_venue,
        "all_entries": entries
    }

@api_router.delete("/prices/{entry_id}")
async def delete_price_entry(entry_id: str, request: Request):
    user = await get_current_user(request)
    await db.price_entries.delete_one({"entry_id": entry_id, "user_id": user["user_id"]})
    return {"message": "Price entry deleted"}

# ==================== ADMIN PANEL ====================
async def require_admin(request: Request):
    user = await get_current_user(request)
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

@api_router.get("/admin/users")
async def admin_list_users(request: Request, search: Optional[str] = None, tier: Optional[str] = None, page: int = 1, limit: int = 20):
    await require_admin(request)
    
    query = {}
    if search:
        query["$or"] = [
            {"email": {"$regex": search, "$options": "i"}},
            {"name": {"$regex": search, "$options": "i"}}
        ]
    if tier:
        query["subscription_tier"] = tier
    
    skip = (page - 1) * limit
    total = await db.users.count_documents(query)
    users = await db.users.find(query, {"_id": 0, "password_hash": 0, "verification_code": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    
    return {
        "users": users,
        "total": total,
        "page": page,
        "pages": (total + limit - 1) // limit
    }

@api_router.get("/admin/users/{user_id}")
async def admin_get_user(user_id: str, request: Request):
    await require_admin(request)
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Get transaction count and total spending
    txn_count = await db.transactions.count_documents({"user_id": user_id})
    pipeline = [
        {"$match": {"user_id": user_id, "transaction_type": "expense"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    spending = await db.transactions.aggregate(pipeline).to_list(1)
    total_spent = spending[0]["total"] if spending else 0
    
    return {**user, "transaction_count": txn_count, "total_spent": round(total_spent, 2)}

@api_router.put("/admin/users/{user_id}")
async def admin_update_user(user_id: str, data: AdminUserUpdate, request: Request):
    await require_admin(request)
    
    user = await db.users.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    update = {}
    if data.subscription_tier:
        update["subscription_tier"] = data.subscription_tier
    if data.is_student_verified is not None:
        update["is_student_verified"] = data.is_student_verified
    if data.subscription_months:
        current_end = user.get("subscription_end")
        if current_end:
            if isinstance(current_end, str):
                current_end = datetime.fromisoformat(current_end)
        else:
            current_end = datetime.now(timezone.utc)
        new_end = current_end + timedelta(days=data.subscription_months * 30)
        update["subscription_end"] = new_end
    
    if update:
        await db.users.update_one({"user_id": user_id}, {"$set": update})
    
    updated = await db.users.find_one({"user_id": user_id}, {"_id": 0, "password_hash": 0})
    return updated

@api_router.get("/admin/stats")
async def admin_stats(request: Request):
    await require_admin(request)
    
    total_users = await db.users.count_documents({})
    free_users = await db.users.count_documents({"subscription_tier": "free"})
    premium_users = await db.users.count_documents({"subscription_tier": "premium"})
    student_premium = await db.users.count_documents({"subscription_tier": "student_premium"})
    total_transactions = await db.transactions.count_documents({})
    total_donations = await db.payment_transactions.count_documents({"payment_status": "paid"})
    
    # Donations revenue
    donation_pipeline = [
        {"$match": {"payment_status": "paid"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    donation_rev = await db.payment_transactions.aggregate(donation_pipeline).to_list(1)
    total_revenue = donation_rev[0]["total"] if donation_rev else 0
    
    return {
        "total_users": total_users,
        "free_users": free_users,
        "premium_users": premium_users,
        "student_premium_users": student_premium,
        "total_transactions": total_transactions,
        "total_donations": total_donations,
        "total_revenue": round(total_revenue, 2)
    }

# ==================== DONATIONS (STRIPE) ====================
DONATION_PACKAGES = {
    "coffee": {"name": "Buy us a Coffee", "amount": 2.00, "emoji": "coffee"},
    "lunch": {"name": "Buy us Lunch", "amount": 5.00, "emoji": "lunch"},
    "textbook": {"name": "Buy us a Textbook", "amount": 15.00, "emoji": "textbook"},
    "month": {"name": "Fund a Month", "amount": 30.00, "emoji": "month"},
}

@api_router.post("/donations/checkout")
async def create_donation_checkout(data: DonationRequest, request: Request, http_request: Request):
    if data.package_id not in DONATION_PACKAGES:
        raise HTTPException(status_code=400, detail="Invalid donation package")
    
    package = DONATION_PACKAGES[data.package_id]
    
    # Try to get current user (optional - donations can be anonymous)
    user_email = "anonymous"
    try:
        user = await get_current_user(request)
        user_email = user.get("email", "anonymous")
    except:
        pass
    
    stripe_key = os.environ.get("STRIPE_API_KEY")
    host_url = str(http_request.base_url).rstrip("/")
    webhook_url = f"{host_url}api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url=webhook_url)
    
    success_url = f"{data.origin_url}/donate?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{data.origin_url}/donate"
    
    checkout_request = CheckoutSessionRequest(
        amount=package["amount"],
        currency="gbp",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "type": "donation",
            "package_id": data.package_id,
            "package_name": package["name"],
            "user_email": user_email
        }
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Record transaction
    await db.payment_transactions.insert_one({
        "transaction_id": f"don_{uuid.uuid4().hex[:12]}",
        "session_id": session.session_id,
        "amount": package["amount"],
        "currency": "gbp",
        "package_id": data.package_id,
        "package_name": package["name"],
        "user_email": user_email,
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc)
    })
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/donations/status/{session_id}")
async def check_donation_status(session_id: str, request: Request):
    stripe_key = os.environ.get("STRIPE_API_KEY")
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}api/webhook/stripe"
    
    stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url=webhook_url)
    status = await stripe_checkout.get_checkout_status(session_id)
    
    # Update DB
    existing = await db.payment_transactions.find_one({"session_id": session_id})
    if existing and existing.get("payment_status") != "paid":
        await db.payment_transactions.update_one(
            {"session_id": session_id},
            {"$set": {"payment_status": status.payment_status, "status": status.status}}
        )
    
    return {
        "status": status.status,
        "payment_status": status.payment_status,
        "amount_total": status.amount_total,
        "currency": status.currency
    }

@api_router.get("/donations/packages")
async def get_donation_packages():
    return [{"id": k, **v} for k, v in DONATION_PACKAGES.items()]

# Stripe webhook
@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    stripe_key = os.environ.get("STRIPE_API_KEY")
    host_url = str(request.base_url).rstrip("/")
    webhook_url = f"{host_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=stripe_key, webhook_url=webhook_url)
    
    try:
        event = await stripe_checkout.handle_webhook(body, request.headers.get("Stripe-Signature"))
        if event.payment_status == "paid":
            await db.payment_transactions.update_one(
                {"session_id": event.session_id},
                {"$set": {"payment_status": "paid", "event_type": event.event_type, "event_id": event.event_id}}
            )
        return {"status": "ok"}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        return {"status": "error"}

# ==================== PREMIUM TRIAL ====================
@api_router.post("/premium-trial")
async def activate_premium_trial(request: Request):
    user = await get_current_user(request)
    
    if user.get("subscription_tier") != "free":
        raise HTTPException(status_code=400, detail="Already have a subscription")
    
    # Check if already used trial
    if user.get("trial_used"):
        raise HTTPException(status_code=400, detail="You've already used your free trial")
    
    trial_end = datetime.now(timezone.utc) + timedelta(days=1)
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {
            "subscription_tier": "premium",
            "subscription_end": trial_end,
            "trial_used": True,
            "trial_active": True
        }}
    )
    
    return {"message": "Premium trial activated for 24 hours!", "trial_end": trial_end.isoformat()}

@api_router.get("/premium-trial/status")
async def get_trial_status(request: Request):
    user = await get_current_user(request)
    return {
        "trial_used": user.get("trial_used", False),
        "trial_active": user.get("trial_active", False),
        "subscription_tier": user.get("subscription_tier", "free"),
        "subscription_end": user.get("subscription_end")
    }

# ==================== TERMS OF SERVICE ====================
@api_router.get("/legal/terms")
async def get_terms_of_service():
    return {
        "version": "1.0",
        "last_updated": "2026-03-28",
        "terms": """
# UniFinance Terms of Service

## 1. Agreement to Terms
By accessing or using UniFinance, you agree to be bound by these Terms of Service.

## 2. License to Use
UniFinance grants you a limited, non-exclusive, non-transferable license to access and use the Service for personal, non-commercial purposes. **You do not own the software - you are only paying for the right to use it.**

## 3. Subscription and Payments
- Free tier: Basic features at no cost
- Student Premium: £2.49/month (requires .ac.uk verification)
- Premium: £4.99/month

### 3.1 Referral Program
- Inviters receive 1 free month when their invitee subscribes to Student Premium
- Invitees receive 2 months for the price of 1 on their first subscription

## 4. Refund Policy
**NO REFUNDS WILL BE PROVIDED UNDER ANY CIRCUMSTANCES**, including but not limited to:
- Service discontinuation
- Website shutdown
- Feature changes or removal
- Account termination
- Technical issues

By subscribing, you acknowledge and accept that all payments are final and non-refundable.

## 5. Service Availability
UniFinance is provided "as is" without warranties. We reserve the right to:
- Modify or discontinue features
- Suspend or terminate the service
- Change pricing with notice

## 6. User Responsibilities
You are responsible for:
- Maintaining account security
- Accuracy of financial data entered
- Compliance with applicable laws

## 7. Data Protection
We comply with UK GDPR. Your financial data is encrypted and protected.

## 8. Limitation of Liability
UniFinance shall not be liable for any indirect, incidental, or consequential damages arising from use of the service.

## 9. Changes to Terms
We may update these terms at any time. Continued use constitutes acceptance.

## 10. Contact
For questions: support@unifinance.com

---
© 2026 UniFinance. All rights reserved.
""",
        "key_points": [
            "You are licensing the software, not purchasing it",
            "No refunds under any circumstances",
            "Service may be discontinued at any time",
            "All payments are final"
        ]
    }

@api_router.post("/legal/accept-terms")
async def accept_terms(request: Request):
    user = await get_current_user(request)
    
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {
            "terms_accepted": True,
            "terms_accepted_at": datetime.now(timezone.utc),
            "terms_version": "1.0"
        }}
    )
    
    return {"message": "Terms accepted"}

# ==================== HEALTH CHECK ====================

# ==================== STARTUP ====================
@app.on_event("startup")
async def startup():
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.transactions.create_index([("user_id", 1), ("date", -1)])
    await db.budgets.create_index([("user_id", 1), ("category", 1), ("month", 1), ("year", 1)])
    await db.savings_goals.create_index("user_id")
    await db.user_sessions.create_index("session_token")
    await db.login_attempts.create_index("identifier")
    await db.semester_budgets.create_index([("user_id", 1), ("start_date", -1)])
    await db.houses.create_index("owner_id")
    await db.bills.create_index([("house_id", 1), ("due_date", 1)])
    await db.guardian_links.create_index("share_token", unique=True)
    await db.alerts.create_index([("user_id", 1), ("created_at", -1)])
    await db.recurring_transactions.create_index([("user_id", 1), ("next_date", 1)])
    await db.price_entries.create_index([("user_id", 1), ("product_name", 1)])
    await db.academic_records.create_index([("user_id", 1), ("date", -1)])
    await db.bank_connections.create_index("user_id")
    await db.referral_codes.create_index("referral_code", unique=True)
    await db.payment_transactions.create_index("session_id")
    await db.users.create_index("role")
    
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@unifinance.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": admin_email,
            "name": "Admin",
            "university": "University of Brighton",
            "password_hash": hash_password(admin_password),
            "subscription_tier": "premium",
            "is_student_verified": True,
            "student_email": "admin@brighton.ac.uk",
            "picture": None,
            "exam_mode_enabled": False,
            "role": "admin",
            "notification_preferences": {
                "budget_alerts": True,
                "bill_reminders": True,
                "goal_updates": True,
                "weekly_summary": True,
                "loan_warnings": True
            },
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin user created: {admin_email}")
    elif existing.get("subscription_tier") != "premium" or existing.get("role") != "admin":
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {
                "subscription_tier": "premium",
                "role": "admin",
                "is_student_verified": True,
                "university": "University of Brighton",
                "password_hash": hash_password(admin_password)
            }}
        )
        logger.info(f"Admin user updated to premium: {admin_email}")
    
    # Write test credentials
    creds_path = Path("/app/memory/test_credentials.md")
    creds_path.parent.mkdir(exist_ok=True)
    creds_path.write_text(f"""# Test Credentials - UniFinance App

## Admin Account
- Email: {admin_email}
- Password: {admin_password}
- Role: admin
- Subscription: premium
- University: University of Brighton

## Test User (register via app)
- Email: test@example.com
- Password: testpass123
- Role: user
- Subscription: free

## Student Verified User (register + verify)
- Email: student@brighton.ac.uk
- Password: student123
- Role: user
- Subscription: student_premium

## Auth Endpoints
- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
- POST /api/auth/session (Google OAuth)

## New Feature Endpoints
- POST /api/semester-budgets
- POST /api/loan-stretch
- POST /api/houses
- POST /api/guardian-links
- GET /api/discounts
- GET /api/local-costs
- POST /api/ai/chat
- GET /api/export/transactions
- POST /api/recurring-transactions
- GET /api/alerts
""")
    logger.info("Startup complete")

@app.on_event("shutdown")
async def shutdown():
    client.close()

# Include router
app.include_router(api_router)

# CORS
cors_origins = os.environ.get('CORS_ORIGINS', '*')
if cors_origins == '*':
    origins = ['*']
else:
    origins = [o.strip() for o in cors_origins.split(',')]

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)
