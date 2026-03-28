from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends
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
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from enum import Enum

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Configuration
JWT_SECRET = os.environ.get('JWT_SECRET', secrets.token_hex(32))
JWT_ALGORITHM = "HS256"

# App setup
app = FastAPI(title="StudentBudget API")
api_router = APIRouter(prefix="/api")

# Configure logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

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
    OTHER = "other"

class IncomeCategory(str, Enum):
    STUDENT_LOAN = "student_loan"
    PART_TIME_JOB = "part_time_job"
    GRANTS = "grants"
    ALLOWANCE = "allowance"
    OTHER = "other"

# ==================== MODELS ====================
class UserBase(BaseModel):
    email: EmailStr
    name: str

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    subscription_tier: str = "free"
    is_student_verified: bool = False
    student_email: Optional[str] = None
    created_at: datetime
    picture: Optional[str] = None

class TransactionCreate(BaseModel):
    amount: float
    description: str
    transaction_type: TransactionType
    category: str
    date: Optional[datetime] = None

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

class BudgetCreate(BaseModel):
    category: str
    monthly_limit: float
    month: int  # 1-12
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
    
    # Also check session_token for Google OAuth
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

# ==================== AUTH ROUTES ====================
@api_router.post("/auth/register")
async def register(user_data: UserCreate, response: Response):
    email = user_data.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": email,
        "name": user_data.name,
        "password_hash": hash_password(user_data.password),
        "subscription_tier": "free",
        "is_student_verified": False,
        "student_email": None,
        "picture": None,
        "created_at": datetime.now(timezone.utc)
    }
    await db.users.insert_one(user_doc)
    
    access_token = create_access_token(user_id, email)
    refresh_token = create_refresh_token(user_id)
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=3600, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    user_doc.pop("password_hash", None)
    user_doc.pop("_id", None)
    return UserResponse(**user_doc)

@api_router.post("/auth/login")
async def login(credentials: UserLogin, response: Response, request: Request):
    email = credentials.email.lower()
    identifier = f"{request.client.host}:{email}"
    
    # Check brute force lockout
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
    
    # Clear failed attempts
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
    
    # Check if user exists
    user = await db.users.find_one({"email": email}, {"_id": 0})
    
    if not user:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user_doc = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "password_hash": None,
            "subscription_tier": "free",
            "is_student_verified": False,
            "student_email": None,
            "picture": picture,
            "created_at": datetime.now(timezone.utc)
        }
        await db.users.insert_one(user_doc)
        user = user_doc
    else:
        # Update picture if changed
        if picture and user.get("picture") != picture:
            await db.users.update_one({"email": email}, {"$set": {"picture": picture}})
            user["picture"] = picture
    
    # Store session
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

# ==================== STUDENT VERIFICATION ====================
@api_router.post("/user/verify-student")
async def verify_student_email(data: StudentVerification, request: Request):
    user = await get_current_user(request)
    student_email = data.student_email.lower()
    
    # Check if it's a valid UK university email
    if not student_email.endswith(".ac.uk"):
        raise HTTPException(status_code=400, detail="Please use a valid UK university email (.ac.uk)")
    
    # Update user
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"is_student_verified": True, "student_email": student_email}}
    )
    
    # If they have premium, upgrade to student_premium pricing
    updated_user = await db.users.find_one({"user_id": user["user_id"]}, {"_id": 0, "password_hash": 0})
    return UserResponse(**updated_user)

# ==================== SUBSCRIPTION ====================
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

# ==================== TRANSACTIONS ====================
@api_router.post("/transactions", response_model=TransactionResponse)
async def create_transaction(data: TransactionCreate, request: Request):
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
        "created_at": datetime.now(timezone.utc)
    }
    await db.transactions.insert_one(transaction_doc)
    
    transaction_doc.pop("_id", None)
    return TransactionResponse(**transaction_doc)

@api_router.get("/transactions", response_model=List[TransactionResponse])
async def get_transactions(request: Request, limit: int = 50, offset: int = 0):
    user = await get_current_user(request)
    
    transactions = await db.transactions.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).sort("date", -1).skip(offset).limit(limit).to_list(limit)
    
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
    
    # Calculate spent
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
    
    # Calculate spent for each budget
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
async def contribute_to_goal(goal_id: str, data: SavingsContribution, request: Request):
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
    
    # Get all transactions for the month
    transactions = await db.transactions.find({
        "user_id": user["user_id"],
        "date": {"$gte": start_date, "$lt": end_date}
    }, {"_id": 0}).to_list(1000)
    
    total_income = sum(t["amount"] for t in transactions if t["transaction_type"] == "income")
    total_expenses = sum(t["amount"] for t in transactions if t["transaction_type"] == "expense")
    
    # Category breakdown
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
    
    # Check if premium
    if user.get("subscription_tier") == "free":
        raise HTTPException(status_code=403, detail="Premium feature - upgrade to access")
    
    now = datetime.now(timezone.utc)
    trends = []
    
    for i in range(6):  # Last 6 months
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
            "income": income,
            "expenses": expenses
        })
    
    return {"trends": list(reversed(trends))}

# ==================== AI INSIGHTS (PREMIUM) ====================
@api_router.post("/ai/insights")
async def get_ai_insights(data: AIInsightRequest, request: Request):
    user = await get_current_user(request)
    
    # Check if premium
    if user.get("subscription_tier") == "free":
        raise HTTPException(status_code=403, detail="Premium feature - upgrade to access AI insights")
    
    # Get recent transactions for context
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
    
    # Use AI to generate insights
    from emergentintegrations.llm.chat import LlmChat, UserMessage
    
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="AI service not configured")
    
    context = f"""
    User's financial summary for the last 30 days:
    - Total Income: £{total_income:.2f}
    - Total Expenses: £{total_expenses:.2f}
    - Balance: £{total_income - total_expenses:.2f}
    - Spending by category: {category_spending}
    
    The user is a UK university student trying to manage their budget.
    """
    
    question = data.question or "Give me personalized budgeting tips and insights based on my spending."
    
    chat = LlmChat(
        api_key=api_key,
        session_id=f"insights_{user['user_id']}_{uuid.uuid4().hex[:8]}",
        system_message="You are a friendly financial advisor specializing in helping UK university students manage their budgets. Provide practical, actionable advice in British English. Keep responses concise and encouraging."
    ).with_model("openai", "gpt-5.2")
    
    user_message = UserMessage(text=f"{context}\n\nUser question: {question}")
    
    try:
        response = await chat.send_message(user_message)
        return {"insight": response, "context": {"income": total_income, "expenses": total_expenses, "categories": category_spending}}
    except Exception as e:
        logger.error(f"AI insight error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate insights")

# ==================== HEALTH CHECK ====================
@api_router.get("/")
async def root():
    return {"message": "StudentBudget API", "status": "healthy"}

@api_router.get("/health")
async def health_check():
    return {"status": "healthy"}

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
    
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@studentbudget.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": admin_email,
            "name": "Admin",
            "password_hash": hash_password(admin_password),
            "subscription_tier": "premium",
            "is_student_verified": False,
            "student_email": None,
            "picture": None,
            "role": "admin",
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin user created: {admin_email}")
    
    # Write test credentials
    creds_path = Path("/app/memory/test_credentials.md")
    creds_path.parent.mkdir(exist_ok=True)
    creds_path.write_text(f"""# Test Credentials - StudentBudget App

## Admin Account
- Email: {admin_email}
- Password: {admin_password}
- Role: admin
- Subscription: premium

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
""")
    logger.info("Startup complete")

@app.on_event("shutdown")
async def shutdown():
    client.close()

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:3000"), "https://student-budget-19.preview.emergentagent.com"],
    allow_methods=["*"],
    allow_headers=["*"],
)
