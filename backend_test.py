import requests
import sys
import json
from datetime import datetime
import uuid

class UniFinanceAPITester:
    def __init__(self, base_url="https://student-budget-19.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.session = requests.Session()
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []
        
        # Test users
        self.test_user_email = f"test_{uuid.uuid4().hex[:8]}@example.com"
        self.test_user_password = "testpass123"
        self.student_email = f"student_{uuid.uuid4().hex[:8]}@brighton.ac.uk"
        self.student_password = "student123"
        
        # Admin credentials
        self.admin_email = "admin@studentbudget.com"
        self.admin_password = "admin123"
        
        # Store created resources for cleanup
        self.created_transactions = []
        self.created_budgets = []
        self.created_goals = []
        self.created_semesters = []
        self.created_houses = []
        self.created_bills = []
        self.created_guardian_links = []
        self.created_recurring = []

    def log_test(self, name, success, details="", error=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name}")
        else:
            print(f"❌ {name} - {error}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details,
            "error": error
        })

    def make_request(self, method, endpoint, data=None, expected_status=200):
        """Make API request and return response"""
        url = f"{self.base_url}/{endpoint}"
        
        try:
            if method == 'GET':
                response = self.session.get(url)
            elif method == 'POST':
                response = self.session.post(url, json=data)
            elif method == 'DELETE':
                response = self.session.delete(url)
            else:
                return None, f"Unsupported method: {method}"
            
            if response.status_code == expected_status:
                try:
                    return response.json(), None
                except:
                    return {"message": "success"}, None
            else:
                return None, f"Expected {expected_status}, got {response.status_code}: {response.text}"
                
        except Exception as e:
            return None, f"Request failed: {str(e)}"

    def test_health_check(self):
        """Test API health endpoints"""
        data, error = self.make_request('GET', '')
        success = data is not None and 'message' in data
        self.log_test("Health Check", success, 
                     details=str(data) if data else "", 
                     error=error or "")

    def test_user_registration(self):
        """Test user registration"""
        user_data = {
            "email": self.test_user_email,
            "name": "Test User",
            "password": self.test_user_password
        }
        
        data, error = self.make_request('POST', 'auth/register', user_data, 200)
        success = data is not None and 'user_id' in data
        self.log_test("User Registration", success,
                     details=f"Created user: {data.get('email') if data else 'None'}",
                     error=error or "")
        return success

    def test_user_login(self):
        """Test user login"""
        login_data = {
            "email": self.test_user_email,
            "password": self.test_user_password
        }
        
        data, error = self.make_request('POST', 'auth/login', login_data, 200)
        success = data is not None and 'user_id' in data
        self.log_test("User Login", success,
                     details=f"Logged in user: {data.get('email') if data else 'None'}",
                     error=error or "")
        return success

    def test_get_current_user(self):
        """Test getting current user info"""
        data, error = self.make_request('GET', 'auth/me', expected_status=200)
        success = data is not None and 'user_id' in data
        self.log_test("Get Current User", success,
                     details=f"User: {data.get('email') if data else 'None'}",
                     error=error or "")
        return success

    def test_student_verification(self):
        """Test student email verification"""
        verification_data = {
            "student_email": self.student_email
        }
        
        data, error = self.make_request('POST', 'user/verify-student', verification_data, 200)
        success = data is not None and data.get('is_student_verified') == True
        self.log_test("Student Verification", success,
                     details=f"Verified: {data.get('is_student_verified') if data else 'None'}",
                     error=error or "")
        return success

    def test_subscription_upgrade(self):
        """Test subscription upgrade"""
        upgrade_data = {
            "tier": "premium"
        }
        
        data, error = self.make_request('POST', 'user/upgrade', upgrade_data, 200)
        success = data is not None and data.get('subscription_tier') == 'premium'
        self.log_test("Subscription Upgrade", success,
                     details=f"Tier: {data.get('subscription_tier') if data else 'None'}",
                     error=error or "")
        return success

    def test_create_transaction(self):
        """Test creating a transaction"""
        transaction_data = {
            "amount": 25.50,
            "description": "Test grocery shopping",
            "transaction_type": "expense",
            "category": "food"
        }
        
        data, error = self.make_request('POST', 'transactions', transaction_data, 200)
        success = data is not None and 'transaction_id' in data
        if success and data:
            self.created_transactions.append(data['transaction_id'])
        
        self.log_test("Create Transaction", success,
                     details=f"Transaction ID: {data.get('transaction_id') if data else 'None'}",
                     error=error or "")
        return success

    def test_get_transactions(self):
        """Test getting transactions list"""
        data, error = self.make_request('GET', 'transactions', expected_status=200)
        success = data is not None and isinstance(data, list)
        self.log_test("Get Transactions", success,
                     details=f"Found {len(data) if data else 0} transactions",
                     error=error or "")
        return success

    def test_create_budget(self):
        """Test creating a budget"""
        now = datetime.now()
        budget_data = {
            "category": "food",
            "monthly_limit": 200.00,
            "month": now.month,
            "year": now.year
        }
        
        data, error = self.make_request('POST', 'budgets', budget_data, 200)
        success = data is not None and 'budget_id' in data
        if success and data:
            self.created_budgets.append(data['budget_id'])
        
        self.log_test("Create Budget", success,
                     details=f"Budget ID: {data.get('budget_id') if data else 'None'}",
                     error=error or "")
        return success

    def test_get_budgets(self):
        """Test getting budgets list"""
        data, error = self.make_request('GET', 'budgets', expected_status=200)
        success = data is not None and isinstance(data, list)
        self.log_test("Get Budgets", success,
                     details=f"Found {len(data) if data else 0} budgets",
                     error=error or "")
        return success

    def test_create_savings_goal(self):
        """Test creating a savings goal"""
        goal_data = {
            "name": "Test Emergency Fund",
            "target_amount": 1000.00
        }
        
        data, error = self.make_request('POST', 'savings-goals', goal_data, 200)
        success = data is not None and 'goal_id' in data
        if success and data:
            self.created_goals.append(data['goal_id'])
        
        self.log_test("Create Savings Goal", success,
                     details=f"Goal ID: {data.get('goal_id') if data else 'None'}",
                     error=error or "")
        return success

    def test_contribute_to_goal(self):
        """Test contributing to savings goal"""
        if not self.created_goals:
            self.log_test("Contribute to Goal", False, error="No goals created to test")
            return False
        
        goal_id = self.created_goals[0]
        contribution_data = {
            "amount": 50.00
        }
        
        data, error = self.make_request('POST', f'savings-goals/{goal_id}/contribute', contribution_data, 200)
        success = data is not None and data.get('current_amount') == 50.00
        self.log_test("Contribute to Goal", success,
                     details=f"Current amount: {data.get('current_amount') if data else 'None'}",
                     error=error or "")
        return success

    def test_get_savings_goals(self):
        """Test getting savings goals list"""
        data, error = self.make_request('GET', 'savings-goals', expected_status=200)
        success = data is not None and isinstance(data, list)
        self.log_test("Get Savings Goals", success,
                     details=f"Found {len(data) if data else 0} goals",
                     error=error or "")
        return success

    def test_analytics_summary(self):
        """Test analytics summary endpoint"""
        data, error = self.make_request('GET', 'analytics/summary', expected_status=200)
        success = data is not None and 'total_income' in data and 'total_expenses' in data
        self.log_test("Analytics Summary", success,
                     details=f"Income: {data.get('total_income') if data else 'None'}, Expenses: {data.get('total_expenses') if data else 'None'}",
                     error=error or "")
        return success

    def test_ai_insights_premium_required(self):
        """Test AI insights requires premium"""
        insight_data = {
            "question": "How can I save more money?"
        }
        
        # Should fail for free users
        data, error = self.make_request('POST', 'ai/insights', insight_data, 403)
        success = error is None  # 403 is expected for free users
        self.log_test("AI Insights Premium Required", success,
                     details="Correctly blocked for free users",
                     error=error or "")
        return success

    def test_ai_insights_with_premium(self):
        """Test AI insights with premium subscription"""
        # First upgrade to premium
        if not self.test_subscription_upgrade():
            return False
        
        insight_data = {
            "question": "How can I save more money?"
        }
        
        data, error = self.make_request('POST', 'ai/insights', insight_data, 200)
        success = data is not None and 'insight' in data
        self.log_test("AI Insights with Premium", success,
                     details=f"Got insight: {bool(data.get('insight')) if data else False}",
                     error=error or "")
        return success

    def test_create_semester_budget(self):
        """Test creating a semester budget"""
        from datetime import datetime, timedelta
        start_date = datetime.now()
        end_date = start_date + timedelta(days=120)  # 4 month semester
        
        semester_data = {
            "semester_name": "Test Autumn 2025",
            "start_date": start_date.isoformat(),
            "end_date": end_date.isoformat(),
            "loan_amount": 3000.00,
            "other_income": 500.00,
            "fixed_costs": [],
            "category_limits": {"food": 300, "transport": 100}
        }
        
        data, error = self.make_request('POST', 'semester-budgets', semester_data, 200)
        success = data is not None and 'semester_id' in data
        if success and data:
            self.created_semesters.append(data['semester_id'])
        
        self.log_test("Create Semester Budget", success,
                     details=f"Semester ID: {data.get('semester_id') if data else 'None'}",
                     error=error or "")
        return success

    def test_get_semester_budgets(self):
        """Test getting semester budgets"""
        data, error = self.make_request('GET', 'semester-budgets', expected_status=200)
        success = data is not None and isinstance(data, list)
        self.log_test("Get Semester Budgets", success,
                     details=f"Found {len(data) if data else 0} semesters",
                     error=error or "")
        return success

    def test_loan_stretch_calculator(self):
        """Test loan stretch calculator"""
        from datetime import datetime, timedelta
        end_date = datetime.now() + timedelta(days=90)
        
        stretch_data = {
            "loan_amount": 2000.00,
            "semester_end_date": end_date.isoformat()
        }
        
        data, error = self.make_request('POST', 'loan-stretch', stretch_data, 200)
        success = data is not None and 'days_remaining' in data and 'warning_level' in data
        self.log_test("Loan Stretch Calculator", success,
                     details=f"Days remaining: {data.get('days_remaining') if data else 'None'}, Warning: {data.get('warning_level') if data else 'None'}",
                     error=error or "")
        return success

    def test_create_house(self):
        """Test creating a house"""
        house_data = {
            "name": "Test Student House",
            "monthly_rent": 1200.00,
            "housemates": []
        }
        
        data, error = self.make_request('POST', 'houses', house_data, 200)
        success = data is not None and 'house_id' in data
        if success and data:
            self.created_houses.append(data['house_id'])
        
        self.log_test("Create House", success,
                     details=f"House ID: {data.get('house_id') if data else 'None'}",
                     error=error or "")
        return success

    def test_get_houses(self):
        """Test getting houses"""
        data, error = self.make_request('GET', 'houses', expected_status=200)
        success = data is not None and isinstance(data, list)
        self.log_test("Get Houses", success,
                     details=f"Found {len(data) if data else 0} houses",
                     error=error or "")
        return success

    def test_create_bill(self):
        """Test creating a bill"""
        if not self.created_houses:
            self.log_test("Create Bill", False, error="No houses created to test")
            return False
        
        from datetime import datetime, timedelta
        due_date = datetime.now() + timedelta(days=30)
        
        bill_data = {
            "house_id": self.created_houses[0],
            "name": "Test Electricity Bill",
            "amount": 80.00,
            "due_date": due_date.isoformat(),
            "split_equally": True
        }
        
        data, error = self.make_request('POST', f'houses/{self.created_houses[0]}/bills', bill_data, 200)
        success = data is not None and 'bill_id' in data
        if success and data:
            self.created_bills.append(data['bill_id'])
        
        self.log_test("Create Bill", success,
                     details=f"Bill ID: {data.get('bill_id') if data else 'None'}",
                     error=error or "")
        return success

    def test_get_student_discounts(self):
        """Test getting student discounts (mocked)"""
        data, error = self.make_request('GET', 'discounts', expected_status=200)
        success = data is not None and isinstance(data, list) and len(data) > 0
        self.log_test("Get Student Discounts", success,
                     details=f"Found {len(data) if data else 0} discounts",
                     error=error or "")
        return success

    def test_get_local_costs(self):
        """Test getting local costs (mocked)"""
        data, error = self.make_request('GET', 'local-costs', expected_status=200)
        success = data is not None and isinstance(data, list) and len(data) > 0
        self.log_test("Get Local Costs", success,
                     details=f"Found {len(data) if data else 0} universities",
                     error=error or "")
        return success

    def test_ai_chat_premium_required(self):
        """Test AI chat requires premium"""
        chat_data = {
            "message": "How can I budget better?"
        }
        
        # Should fail for free users
        data, error = self.make_request('POST', 'ai/chat', chat_data, 403)
        success = error is None  # 403 is expected for free users
        self.log_test("AI Chat Premium Required", success,
                     details="Correctly blocked for free users",
                     error=error or "")
        return success

    def test_create_guardian_link(self):
        """Test creating guardian link"""
        guardian_data = {
            "guardian_email": "parent@example.com",
            "access_level": "limited"
        }
        
        data, error = self.make_request('POST', 'guardian-links', guardian_data, 200)
        success = data is not None and 'link_id' in data and 'share_token' in data
        if success and data:
            self.created_guardian_links.append(data['link_id'])
        
        self.log_test("Create Guardian Link", success,
                     details=f"Link ID: {data.get('link_id') if data else 'None'}",
                     error=error or "")
        return success

    def test_get_guardian_links(self):
        """Test getting guardian links"""
        data, error = self.make_request('GET', 'guardian-links', expected_status=200)
        success = data is not None and isinstance(data, list)
        self.log_test("Get Guardian Links", success,
                     details=f"Found {len(data) if data else 0} links",
                     error=error or "")
        return success

    def test_create_recurring_transaction(self):
        """Test creating recurring transaction"""
        from datetime import datetime, timedelta
        start_date = datetime.now()
        
        recurring_data = {
            "amount": 50.00,
            "description": "Weekly groceries",
            "transaction_type": "expense",
            "category": "groceries",
            "frequency": "weekly",
            "start_date": start_date.isoformat()
        }
        
        data, error = self.make_request('POST', 'recurring-transactions', recurring_data, 200)
        success = data is not None and 'recurring_id' in data
        if success and data:
            self.created_recurring.append(data['recurring_id'])
        
        self.log_test("Create Recurring Transaction", success,
                     details=f"Recurring ID: {data.get('recurring_id') if data else 'None'}",
                     error=error or "")
        return success

    def test_get_recurring_transactions(self):
        """Test getting recurring transactions"""
        data, error = self.make_request('GET', 'recurring-transactions', expected_status=200)
        success = data is not None and isinstance(data, list)
        self.log_test("Get Recurring Transactions", success,
                     details=f"Found {len(data) if data else 0} recurring transactions",
                     error=error or "")
        return success

    def test_get_alerts(self):
        """Test getting alerts"""
        data, error = self.make_request('GET', 'alerts', expected_status=200)
        success = data is not None and isinstance(data, list)
        self.log_test("Get Alerts", success,
                     details=f"Found {len(data) if data else 0} alerts",
                     error=error or "")
        return success

    def test_csv_export_transactions(self):
        """Test CSV export of transactions"""
        # This endpoint returns CSV, not JSON
        url = f"{self.base_url}/export/transactions"
        try:
            response = self.session.get(url)
            success = response.status_code == 200 and 'text/csv' in response.headers.get('content-type', '')
            self.log_test("CSV Export Transactions", success,
                         details=f"Content-Type: {response.headers.get('content-type', 'None')}",
                         error="" if success else f"Status: {response.status_code}")
        except Exception as e:
            self.log_test("CSV Export Transactions", False, error=str(e))
        return success

    def test_logout(self):
        """Test user logout"""
        data, error = self.make_request('POST', 'auth/logout', expected_status=200)
        success = data is not None and 'message' in data
        self.log_test("User Logout", success,
                     details=str(data) if data else "",
                     error=error or "")
        return success

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting UniFinance API Tests...")
        print(f"📍 Testing against: {self.base_url}")
        print("=" * 60)
        
        # Health check
        self.test_health_check()
        
        # Authentication flow
        if self.test_user_registration():
            if self.test_user_login():
                self.test_get_current_user()
                
                # Student verification
                self.test_student_verification()
                
                # Transactions
                self.test_create_transaction()
                self.test_get_transactions()
                
                # Budgets
                self.test_create_budget()
                self.test_get_budgets()
                
                # Savings goals
                self.test_create_savings_goal()
                self.test_contribute_to_goal()
                self.test_get_savings_goals()
                
                # Analytics
                self.test_analytics_summary()
                
                # NEW UNIFINANCE FEATURES
                # Semester budgets
                self.test_create_semester_budget()
                self.test_get_semester_budgets()
                self.test_loan_stretch_calculator()
                
                # Housemates & Bills
                self.test_create_house()
                self.test_get_houses()
                self.test_create_bill()
                
                # Student discounts & local costs (mocked)
                self.test_get_student_discounts()
                self.test_get_local_costs()
                
                # Guardian links
                self.test_create_guardian_link()
                self.test_get_guardian_links()
                
                # Recurring transactions
                self.test_create_recurring_transaction()
                self.test_get_recurring_transactions()
                
                # Alerts
                self.test_get_alerts()
                
                # CSV Export
                self.test_csv_export_transactions()
                
                # AI features (premium required)
                self.test_ai_insights_premium_required()
                self.test_ai_chat_premium_required()
                
                # Test with premium
                if self.test_subscription_upgrade():
                    self.test_ai_insights_with_premium()
                
                # Logout
                self.test_logout()
        
        # Print summary
        print("=" * 60)
        print(f"📊 Tests completed: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print("❌ Some tests failed")
            return 1

def main():
    tester = UniFinanceAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())