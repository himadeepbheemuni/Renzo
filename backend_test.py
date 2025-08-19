import requests
import sys
import json
import os
import tempfile
from datetime import datetime

class RenzoAPITester:
    def __init__(self, base_url="https://renzo-collab.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_user_email = f"test_user_{datetime.now().strftime('%H%M%S')}@test.com"
        self.test_user_data = {
            "name": "Test User",
            "email": self.test_user_email,
            "password": "TestPass123!",
            "talent": "Singer"
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None, files=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}" if not endpoint.startswith('http') else endpoint
        
        if headers is None:
            headers = {'Content-Type': 'application/json'}
        
        if self.token and 'Authorization' not in headers:
            headers['Authorization'] = f'Bearer {self.token}'
        
        # Remove Content-Type for file uploads
        if files:
            headers.pop('Content-Type', None)

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        print(f"   Method: {method}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    response = requests.post(url, data=data, files=files, headers=headers)
                else:
                    response = requests.post(url, json=data, headers=headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    response_data = response.json()
                    print(f"   Response: {json.dumps(response_data, indent=2)[:200]}...")
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Error: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test the root API endpoint"""
        return self.run_test("Root Endpoint", "GET", "", 200)

    def test_user_registration(self):
        """Test user registration"""
        success, response = self.run_test(
            "User Registration",
            "POST",
            "auth/register",
            200,
            data=self.test_user_data
        )
        if success and 'access_token' in response:
            self.token = response['access_token']
            if 'user' in response:
                self.user_id = response['user']['id']
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_duplicate_registration(self):
        """Test duplicate user registration (should fail)"""
        return self.run_test(
            "Duplicate Registration",
            "POST",
            "auth/register",
            400,
            data=self.test_user_data
        )

    def test_user_login(self):
        """Test user login"""
        login_data = {
            "email": self.test_user_data["email"],
            "password": self.test_user_data["password"]
        }
        success, response = self.run_test(
            "User Login",
            "POST",
            "auth/login",
            200,
            data=login_data
        )
        if success and 'access_token' in response:
            # Update token from login
            self.token = response['access_token']
            return True
        return False

    def test_invalid_login(self):
        """Test login with invalid credentials"""
        invalid_data = {
            "email": self.test_user_data["email"],
            "password": "wrongpassword"
        }
        return self.run_test(
            "Invalid Login",
            "POST",
            "auth/login",
            400,
            data=invalid_data
        )

    def test_get_current_user(self):
        """Test getting current user profile"""
        return self.run_test(
            "Get Current User",
            "GET",
            "me",
            200
        )

    def test_update_profile(self):
        """Test updating user profile"""
        profile_data = {
            "name": "Updated Test User",
            "talent": "Singer/Songwriter",
            "bio": "I love music and collaboration",
            "location": "New York",
            "skills": ["Singing", "Songwriting"],
            "looking_for_collaboration": True
        }
        return self.run_test(
            "Update Profile",
            "PUT",
            "me",
            200,
            data=profile_data
        )

    def test_get_talents(self):
        """Test getting list of talents"""
        return self.run_test(
            "Get Talents",
            "GET",
            "talents",
            200
        )

    def test_create_performance(self):
        """Test creating a performance"""
        performance_data = {
            "title": "My Amazing Song",
            "description": "A beautiful ballad about love",
            "video_url": "https://youtube.com/watch?v=example",
            "tags": ["ballad", "love", "acoustic"]
        }
        success, response = self.run_test(
            "Create Performance",
            "POST",
            "performances",
            200,
            data=performance_data
        )
        if success and 'id' in response:
            self.performance_id = response['id']
            return True
        return False

    def test_get_performances(self):
        """Test getting list of performances"""
        return self.run_test(
            "Get Performances",
            "GET",
            "performances",
            200
        )

    def test_get_my_performances(self):
        """Test getting current user's performances"""
        return self.run_test(
            "Get My Performances",
            "GET",
            "performances/my",
            200
        )

    def test_get_performance_by_id(self):
        """Test getting a specific performance"""
        if hasattr(self, 'performance_id'):
            return self.run_test(
                "Get Performance by ID",
                "GET",
                f"performances/{self.performance_id}",
                200
            )
        else:
            print("⚠️  Skipping - No performance ID available")
            return True

    def test_like_performance(self):
        """Test liking a performance"""
        if hasattr(self, 'performance_id'):
            return self.run_test(
                "Like Performance",
                "POST",
                f"performances/{self.performance_id}/like",
                200
            )
        else:
            print("⚠️  Skipping - No performance ID available")
            return True

    def test_dashboard_stats(self):
        """Test getting dashboard statistics"""
        return self.run_test(
            "Dashboard Stats",
            "GET",
            "dashboard/stats",
            200
        )

    def test_unauthorized_access(self):
        """Test accessing protected endpoint without token"""
        # Temporarily remove token
        temp_token = self.token
        self.token = None
        
        success, _ = self.run_test(
            "Unauthorized Access",
            "GET",
            "me",
            403  # FastAPI returns 403 for missing auth
        )
        
        # Restore token
        self.token = temp_token
        return success

def main():
    print("🚀 Starting Renzo API Testing...")
    print("=" * 50)
    
    tester = RenzoAPITester()
    
    # Test sequence
    tests = [
        tester.test_root_endpoint,
        tester.test_user_registration,
        tester.test_duplicate_registration,
        tester.test_user_login,
        tester.test_invalid_login,
        tester.test_unauthorized_access,
        tester.test_get_current_user,
        tester.test_update_profile,
        tester.test_get_talents,
        tester.test_create_performance,
        tester.test_get_performances,
        tester.test_get_my_performances,
        tester.test_get_performance_by_id,
        tester.test_like_performance,
        tester.test_dashboard_stats,
    ]
    
    failed_tests = []
    
    for test in tests:
        try:
            if not test():
                failed_tests.append(test.__name__)
        except Exception as e:
            print(f"❌ {test.__name__} crashed: {str(e)}")
            failed_tests.append(test.__name__)
    
    # Print final results
    print("\n" + "=" * 50)
    print("📊 FINAL RESULTS")
    print("=" * 50)
    print(f"Tests run: {tester.tests_run}")
    print(f"Tests passed: {tester.tests_passed}")
    print(f"Tests failed: {tester.tests_run - tester.tests_passed}")
    print(f"Success rate: {(tester.tests_passed / tester.tests_run * 100):.1f}%")
    
    if failed_tests:
        print(f"\n❌ Failed tests: {', '.join(failed_tests)}")
        return 1
    else:
        print("\n✅ All tests passed!")
        return 0

if __name__ == "__main__":
    sys.exit(main())