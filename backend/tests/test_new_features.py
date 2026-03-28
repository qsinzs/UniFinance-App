"""
Test suite for UniFinance New Features Batch:
- Price Tracker (Custom Price Tracking)
- Academic Tracker (Exams/Grades/Attendance)
- Societies/Groups (Group Budgets)
- Open Banking (Mock)
- Referral Programme
- Terms of Service
"""

import pytest
import requests
import os
from datetime import datetime, timedelta

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', '').rstrip('/')

class TestSetup:
    """Setup and authentication tests"""
    
    @pytest.fixture(scope="class")
    def session(self):
        """Create a requests session with cookies"""
        return requests.Session()
    
    @pytest.fixture(scope="class")
    def auth_session(self, session):
        """Login and return authenticated session"""
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@studentbudget.com",
            "password": "admin123"
        })
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        return session
    
    def test_health_check(self, session):
        """Test API is accessible"""
        response = session.get(f"{BASE_URL}/api/auth/me")
        # Should return 401 if not logged in, which means API is working
        assert response.status_code in [200, 401], f"API not accessible: {response.status_code}"
        print("✓ API health check passed")


class TestPriceTracker:
    """Price Tracker feature tests"""
    
    @pytest.fixture(scope="class")
    def auth_session(self):
        session = requests.Session()
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@studentbudget.com",
            "password": "admin123"
        })
        assert login_response.status_code == 200, f"Login failed: {login_response.text}"
        return session
    
    def test_create_price_entry(self, auth_session):
        """Test creating a price entry"""
        response = auth_session.post(f"{BASE_URL}/api/prices", json={
            "product_name": "TEST_Double Vodka",
            "venue": "Tiger Tiger",
            "price": 4.50,
            "day_of_week": "friday",
            "notes": "Happy hour deal"
        })
        assert response.status_code == 200, f"Failed to create price entry: {response.text}"
        data = response.json()
        assert "entry_id" in data
        assert data["product_name"] == "TEST_Double Vodka"
        assert data["price"] == 4.50
        assert data["venue"] == "Tiger Tiger"
        print(f"✓ Created price entry: {data['entry_id']}")
        return data["entry_id"]
    
    def test_create_multiple_price_entries(self, auth_session):
        """Create multiple entries for comparison testing"""
        entries = [
            {"product_name": "TEST_Double Vodka", "venue": "Pryzm", "price": 5.00, "day_of_week": "saturday"},
            {"product_name": "TEST_Double Vodka", "venue": "Tiger Tiger", "price": 3.50, "day_of_week": "wednesday"},
            {"product_name": "TEST_Pint of Lager", "venue": "Student Union", "price": 2.50, "day_of_week": "monday"},
        ]
        for entry in entries:
            response = auth_session.post(f"{BASE_URL}/api/prices", json=entry)
            assert response.status_code == 200, f"Failed to create entry: {response.text}"
        print("✓ Created multiple price entries for comparison")
    
    def test_get_price_entries(self, auth_session):
        """Test getting all price entries"""
        response = auth_session.get(f"{BASE_URL}/api/prices")
        assert response.status_code == 200, f"Failed to get prices: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} price entries")
    
    def test_get_tracked_products(self, auth_session):
        """Test getting unique products with price ranges"""
        response = auth_session.get(f"{BASE_URL}/api/prices/products")
        assert response.status_code == 200, f"Failed to get products: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        # Check structure
        if len(data) > 0:
            product = data[0]
            assert "product_name" in product
            assert "min_price" in product
            assert "max_price" in product
            assert "avg_price" in product
            assert "venues" in product
        print(f"✓ Retrieved {len(data)} tracked products")
    
    def test_compare_prices(self, auth_session):
        """Test price comparison for a product"""
        response = auth_session.get(f"{BASE_URL}/api/prices/compare/TEST_Double Vodka")
        assert response.status_code == 200, f"Failed to compare prices: {response.text}"
        data = response.json()
        assert "product_name" in data
        assert "by_venue" in data
        assert "by_day" in data
        assert "cheapest_day" in data or data["by_day"] == {}
        assert "cheapest_venue" in data or data["by_venue"] == {}
        print(f"✓ Price comparison retrieved - cheapest venue: {data.get('cheapest_venue')}, cheapest day: {data.get('cheapest_day')}")
    
    def test_delete_price_entry(self, auth_session):
        """Test deleting a price entry"""
        # First create an entry to delete
        create_response = auth_session.post(f"{BASE_URL}/api/prices", json={
            "product_name": "TEST_ToDelete",
            "venue": "Test Venue",
            "price": 1.00
        })
        assert create_response.status_code == 200
        entry_id = create_response.json()["entry_id"]
        
        # Delete it
        delete_response = auth_session.delete(f"{BASE_URL}/api/prices/{entry_id}")
        assert delete_response.status_code == 200, f"Failed to delete: {delete_response.text}"
        print(f"✓ Deleted price entry: {entry_id}")


class TestAcademicTracker:
    """Academic Tracker feature tests"""
    
    @pytest.fixture(scope="class")
    def auth_session(self):
        session = requests.Session()
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@studentbudget.com",
            "password": "admin123"
        })
        assert login_response.status_code == 200
        return session
    
    def test_create_exam_record(self, auth_session):
        """Test creating an exam record"""
        response = auth_session.post(f"{BASE_URL}/api/academic/records", json={
            "record_type": "exam",
            "subject": "TEST_Mathematics",
            "date": datetime.now().isoformat(),
            "value": 78.5,
            "notes": "Final exam"
        })
        assert response.status_code == 200, f"Failed to create exam record: {response.text}"
        data = response.json()
        assert "record_id" in data
        assert data["record_type"] == "exam"
        assert data["subject"] == "TEST_Mathematics"
        assert data["value"] == 78.5
        print(f"✓ Created exam record: {data['record_id']}")
    
    def test_create_attendance_record(self, auth_session):
        """Test creating an attendance record"""
        response = auth_session.post(f"{BASE_URL}/api/academic/records", json={
            "record_type": "attendance",
            "subject": "TEST_Computer Science",
            "date": datetime.now().isoformat(),
            "value": 3,
            "notes": "Lecture + Lab"
        })
        assert response.status_code == 200, f"Failed to create attendance record: {response.text}"
        data = response.json()
        assert data["record_type"] == "attendance"
        print(f"✓ Created attendance record: {data['record_id']}")
    
    def test_create_grade_record(self, auth_session):
        """Test creating a grade record"""
        response = auth_session.post(f"{BASE_URL}/api/academic/records", json={
            "record_type": "grade",
            "subject": "TEST_Physics",
            "date": datetime.now().isoformat(),
            "value": 85.0,
            "notes": "Coursework grade"
        })
        assert response.status_code == 200, f"Failed to create grade record: {response.text}"
        print("✓ Created grade record")
    
    def test_get_academic_records(self, auth_session):
        """Test getting all academic records"""
        response = auth_session.get(f"{BASE_URL}/api/academic/records")
        assert response.status_code == 200, f"Failed to get records: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} academic records")
    
    def test_get_records_by_type(self, auth_session):
        """Test filtering records by type"""
        response = auth_session.get(f"{BASE_URL}/api/academic/records?record_type=exam")
        assert response.status_code == 200, f"Failed to filter records: {response.text}"
        data = response.json()
        for record in data:
            assert record["record_type"] == "exam"
        print(f"✓ Filtered to {len(data)} exam records")
    
    def test_academic_correlation(self, auth_session):
        """Test academic-finance correlation (premium feature)"""
        response = auth_session.get(f"{BASE_URL}/api/academic/correlation")
        assert response.status_code == 200, f"Failed to get correlation: {response.text}"
        data = response.json()
        assert "weekly_data" in data
        assert "insights" in data
        assert "total_exams" in data
        print(f"✓ Academic correlation retrieved - {data['total_exams']} exams tracked")
    
    def test_delete_academic_record(self, auth_session):
        """Test deleting an academic record"""
        # Create a record to delete
        create_response = auth_session.post(f"{BASE_URL}/api/academic/records", json={
            "record_type": "exam",
            "subject": "TEST_ToDelete",
            "date": datetime.now().isoformat(),
            "value": 50
        })
        assert create_response.status_code == 200
        record_id = create_response.json()["record_id"]
        
        # Delete it
        delete_response = auth_session.delete(f"{BASE_URL}/api/academic/records/{record_id}")
        assert delete_response.status_code == 200, f"Failed to delete: {delete_response.text}"
        print(f"✓ Deleted academic record: {record_id}")


class TestSocieties:
    """Society/Group Budgets feature tests"""
    
    @pytest.fixture(scope="class")
    def auth_session(self):
        session = requests.Session()
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@studentbudget.com",
            "password": "admin123"
        })
        assert login_response.status_code == 200
        return session
    
    def test_create_group(self, auth_session):
        """Test creating a group/society"""
        response = auth_session.post(f"{BASE_URL}/api/groups", json={
            "name": "TEST_Football Society",
            "description": "University football club budget",
            "total_budget": 500.00,
            "members": []
        })
        assert response.status_code == 200, f"Failed to create group: {response.text}"
        data = response.json()
        assert "group_id" in data
        assert "invite_code" in data
        assert data["name"] == "TEST_Football Society"
        assert data["total_budget"] == 500.00
        print(f"✓ Created group: {data['group_id']} with invite code: {data['invite_code']}")
        return data
    
    def test_get_groups(self, auth_session):
        """Test getting user's groups"""
        response = auth_session.get(f"{BASE_URL}/api/groups")
        assert response.status_code == 200, f"Failed to get groups: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        print(f"✓ Retrieved {len(data)} groups")
        return data
    
    def test_get_group_detail(self, auth_session):
        """Test getting group details"""
        # First get groups to find one
        groups_response = auth_session.get(f"{BASE_URL}/api/groups")
        groups = groups_response.json()
        if len(groups) > 0:
            group_id = groups[0]["group_id"]
            response = auth_session.get(f"{BASE_URL}/api/groups/{group_id}")
            assert response.status_code == 200, f"Failed to get group detail: {response.text}"
            data = response.json()
            assert "group_id" in data
            assert "members" in data
            assert "invite_code" in data
            print(f"✓ Retrieved group detail: {data['name']}")
    
    def test_add_group_expense(self, auth_session):
        """Test adding an expense to a group"""
        # Get a group first
        groups_response = auth_session.get(f"{BASE_URL}/api/groups")
        groups = groups_response.json()
        if len(groups) > 0:
            group_id = groups[0]["group_id"]
            response = auth_session.post(f"{BASE_URL}/api/groups/{group_id}/expenses", json={
                "description": "TEST_Kit purchase",
                "amount": 25.00,
                "category": "equipment"
            })
            assert response.status_code == 200, f"Failed to add expense: {response.text}"
            data = response.json()
            assert "expense_id" in data
            assert data["amount"] == 25.00
            print(f"✓ Added group expense: {data['expense_id']}")
    
    def test_join_group_invalid_code(self, auth_session):
        """Test joining with invalid invite code"""
        response = auth_session.post(f"{BASE_URL}/api/groups/join", json={
            "invite_code": "INVALID123"
        })
        assert response.status_code == 404, f"Expected 404 for invalid code: {response.status_code}"
        print("✓ Invalid invite code correctly rejected")


class TestOpenBanking:
    """Open Banking (Mock) feature tests"""
    
    @pytest.fixture(scope="class")
    def auth_session(self):
        session = requests.Session()
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@studentbudget.com",
            "password": "admin123"
        })
        assert login_response.status_code == 200
        return session
    
    def test_get_banking_providers(self, auth_session):
        """Test getting list of supported banks"""
        response = auth_session.get(f"{BASE_URL}/api/banking/providers")
        assert response.status_code == 200, f"Failed to get providers: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        assert len(data) > 0
        # Check structure
        provider = data[0]
        assert "id" in provider
        assert "name" in provider
        assert "supported" in provider
        print(f"✓ Retrieved {len(data)} banking providers")
    
    def test_connect_bank(self, auth_session):
        """Test connecting a mock bank"""
        response = auth_session.post(f"{BASE_URL}/api/banking/connect", json={
            "bank_name": "Monzo",
            "account_type": "current"
        })
        assert response.status_code == 200, f"Failed to connect bank: {response.text}"
        data = response.json()
        assert "connection" in data
        assert "transactions_imported" in data
        assert data["transactions_imported"] == 10
        print(f"✓ Connected bank: {data['connection']['bank_name']} - {data['transactions_imported']} transactions imported")
        return data["connection"]["connection_id"]
    
    def test_get_bank_connections(self, auth_session):
        """Test getting bank connections"""
        response = auth_session.get(f"{BASE_URL}/api/banking/connections")
        assert response.status_code == 200, f"Failed to get connections: {response.text}"
        data = response.json()
        assert isinstance(data, list)
        if len(data) > 0:
            conn = data[0]
            assert "connection_id" in conn
            assert "bank_name" in conn
            assert "balance" in conn
            assert "last_synced" in conn
        print(f"✓ Retrieved {len(data)} bank connections")
        return data
    
    def test_sync_bank_transactions(self, auth_session):
        """Test syncing transactions from a connected bank"""
        # Get connections first
        connections = auth_session.get(f"{BASE_URL}/api/banking/connections").json()
        if len(connections) > 0:
            connection_id = connections[0]["connection_id"]
            response = auth_session.post(f"{BASE_URL}/api/banking/sync/{connection_id}")
            assert response.status_code == 200, f"Failed to sync: {response.text}"
            data = response.json()
            assert "message" in data
            print(f"✓ Synced bank: {data['message']}")
    
    def test_disconnect_bank(self, auth_session):
        """Test disconnecting a bank"""
        # First connect a bank to disconnect
        connect_response = auth_session.post(f"{BASE_URL}/api/banking/connect", json={
            "bank_name": "Starling Bank",
            "account_type": "savings"
        })
        assert connect_response.status_code == 200
        connection_id = connect_response.json()["connection"]["connection_id"]
        
        # Disconnect it
        response = auth_session.delete(f"{BASE_URL}/api/banking/connections/{connection_id}")
        assert response.status_code == 200, f"Failed to disconnect: {response.text}"
        print(f"✓ Disconnected bank: {connection_id}")


class TestReferralProgramme:
    """Referral Programme feature tests"""
    
    @pytest.fixture(scope="class")
    def auth_session(self):
        session = requests.Session()
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@studentbudget.com",
            "password": "admin123"
        })
        assert login_response.status_code == 200
        return session
    
    def test_get_referral_code(self, auth_session):
        """Test getting user's referral code"""
        response = auth_session.get(f"{BASE_URL}/api/referral/code")
        assert response.status_code == 200, f"Failed to get referral code: {response.text}"
        data = response.json()
        assert "referral_code" in data
        assert "user_id" in data
        print(f"✓ Retrieved referral code: {data['referral_code']}")
        return data["referral_code"]
    
    def test_get_referral_stats(self, auth_session):
        """Test getting referral statistics"""
        response = auth_session.get(f"{BASE_URL}/api/referral/stats")
        assert response.status_code == 200, f"Failed to get stats: {response.text}"
        data = response.json()
        assert "referral_code" in data
        assert "uses" in data
        assert "rewards_earned" in data
        assert "free_months" in data
        print(f"✓ Referral stats: {data['uses']} uses, {data['rewards_earned']} rewards, {data['free_months']} free months")
    
    def test_apply_own_referral_code_fails(self, auth_session):
        """Test that user cannot apply their own referral code"""
        # Get own code
        code_response = auth_session.get(f"{BASE_URL}/api/referral/code")
        own_code = code_response.json()["referral_code"]
        
        # Try to apply it
        response = auth_session.post(f"{BASE_URL}/api/referral/apply", json={
            "referral_code": own_code
        })
        assert response.status_code == 400, f"Expected 400 for own code: {response.status_code}"
        print("✓ Correctly rejected applying own referral code")
    
    def test_apply_invalid_referral_code(self, auth_session):
        """Test applying an invalid referral code"""
        response = auth_session.post(f"{BASE_URL}/api/referral/apply", json={
            "referral_code": "INVALID123"
        })
        assert response.status_code == 404, f"Expected 404 for invalid code: {response.status_code}"
        print("✓ Correctly rejected invalid referral code")


class TestTermsOfService:
    """Terms of Service feature tests"""
    
    @pytest.fixture(scope="class")
    def auth_session(self):
        session = requests.Session()
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@studentbudget.com",
            "password": "admin123"
        })
        assert login_response.status_code == 200
        return session
    
    def test_get_terms(self, auth_session):
        """Test getting terms of service"""
        response = auth_session.get(f"{BASE_URL}/api/legal/terms")
        assert response.status_code == 200, f"Failed to get terms: {response.text}"
        data = response.json()
        assert "version" in data
        assert "last_updated" in data
        assert "terms" in data
        assert "key_points" in data
        # Check key points include no refunds
        key_points_text = " ".join(data["key_points"]).lower()
        assert "refund" in key_points_text, "Key points should mention refunds"
        print(f"✓ Retrieved terms v{data['version']} with {len(data['key_points'])} key points")
    
    def test_accept_terms(self, auth_session):
        """Test accepting terms of service"""
        response = auth_session.post(f"{BASE_URL}/api/legal/accept-terms")
        assert response.status_code == 200, f"Failed to accept terms: {response.text}"
        data = response.json()
        assert "message" in data
        print("✓ Terms accepted successfully")


class TestCleanup:
    """Cleanup test data"""
    
    @pytest.fixture(scope="class")
    def auth_session(self):
        session = requests.Session()
        login_response = session.post(f"{BASE_URL}/api/auth/login", json={
            "email": "admin@studentbudget.com",
            "password": "admin123"
        })
        assert login_response.status_code == 200
        return session
    
    def test_cleanup_test_prices(self, auth_session):
        """Clean up TEST_ prefixed price entries"""
        response = auth_session.get(f"{BASE_URL}/api/prices")
        if response.status_code == 200:
            entries = response.json()
            deleted = 0
            for entry in entries:
                if entry.get("product_name", "").startswith("TEST_"):
                    auth_session.delete(f"{BASE_URL}/api/prices/{entry['entry_id']}")
                    deleted += 1
            print(f"✓ Cleaned up {deleted} test price entries")
    
    def test_cleanup_test_academic(self, auth_session):
        """Clean up TEST_ prefixed academic records"""
        response = auth_session.get(f"{BASE_URL}/api/academic/records")
        if response.status_code == 200:
            records = response.json()
            deleted = 0
            for record in records:
                if record.get("subject", "").startswith("TEST_"):
                    auth_session.delete(f"{BASE_URL}/api/academic/records/{record['record_id']}")
                    deleted += 1
            print(f"✓ Cleaned up {deleted} test academic records")


if __name__ == "__main__":
    pytest.main([__file__, "-v", "--tb=short"])
