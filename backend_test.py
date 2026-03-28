import requests
import sys
import json
from datetime import datetime
import uuid

class StudentBudgetAPITester:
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
        print("🚀 Starting StudentBudget API Tests...")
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
                
                # AI Insights (premium feature)
                self.test_ai_insights_premium_required()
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
    tester = StudentBudgetAPITester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())