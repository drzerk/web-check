import requests
import sys
import json
import time
from datetime import datetime

class LiveStreamAPITester:
    def __init__(self, base_url="https://broadcast-app-31.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.tests_run = 0
        self.tests_passed = 0
        self.created_resources = {
            'channels': [],
            'streams': [],
            'recordings': [],
            'notifications': []
        }

    def run_test(self, name, method, endpoint, expected_status, data=None, params=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params)
            elif method == 'POST':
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
                    return True, response_data
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    error_data = response.json()
                    print(f"   Error: {error_data}")
                except:
                    print(f"   Response: {response.text}")
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_root_endpoint(self):
        """Test root API endpoint"""
        return self.run_test("Root API", "GET", "", 200)

    def test_stats_endpoint(self):
        """Test stats endpoint"""
        return self.run_test("Stats", "GET", "stats", 200)

    def test_channel_crud(self):
        """Test channel CRUD operations"""
        print("\n📺 Testing Channel CRUD Operations...")
        
        # Create channel
        channel_data = {
            "name": f"Test Channel {datetime.now().strftime('%H%M%S')}",
            "description": "Test channel description",
            "avatar_url": "https://example.com/avatar.jpg"
        }
        success, channel = self.run_test("Create Channel", "POST", "channels", 200, channel_data)
        if not success:
            return False
        
        channel_id = channel.get('id')
        if channel_id:
            self.created_resources['channels'].append(channel_id)
        
        # Get all channels
        success, channels = self.run_test("Get All Channels", "GET", "channels", 200)
        if not success:
            return False
        
        # Get specific channel
        if channel_id:
            success, _ = self.run_test("Get Channel by ID", "GET", f"channels/{channel_id}", 200)
            if not success:
                return False
        
        # Update channel
        if channel_id:
            update_data = {"name": "Updated Test Channel", "description": "Updated description"}
            success, _ = self.run_test("Update Channel", "PUT", f"channels/{channel_id}", 200, update_data)
            if not success:
                return False
        
        return True

    def test_stream_crud(self):
        """Test stream CRUD operations"""
        print("\n🎥 Testing Stream CRUD Operations...")
        
        # First create a channel for the stream
        channel_data = {
            "name": f"Stream Test Channel {datetime.now().strftime('%H%M%S')}",
            "description": "Channel for stream testing"
        }
        success, channel = self.run_test("Create Channel for Stream", "POST", "channels", 200, channel_data)
        if not success:
            return False
        
        channel_id = channel.get('id')
        if channel_id:
            self.created_resources['channels'].append(channel_id)
        
        # Create stream
        stream_data = {
            "title": f"Test Stream {datetime.now().strftime('%H%M%S')}",
            "description": "Test stream description",
            "channel_id": channel_id,
            "thumbnail_url": "https://example.com/thumb.jpg",
            "stream_url": "rtmp://example.com/live/test"
        }
        success, stream = self.run_test("Create Stream", "POST", "streams", 200, stream_data)
        if not success:
            return False
        
        stream_id = stream.get('id')
        if stream_id:
            self.created_resources['streams'].append(stream_id)
        
        # Get all streams
        success, streams = self.run_test("Get All Streams", "GET", "streams", 200)
        if not success:
            return False
        
        # Get streams by channel
        if channel_id:
            success, _ = self.run_test("Get Streams by Channel", "GET", "streams", 200, params={"channel_id": channel_id})
            if not success:
                return False
        
        # Get live streams
        success, _ = self.run_test("Get Live Streams", "GET", "streams/live", 200)
        if not success:
            return False
        
        # Get specific stream
        if stream_id:
            success, _ = self.run_test("Get Stream by ID", "GET", f"streams/{stream_id}", 200)
            if not success:
                return False
        
        # Update stream
        if stream_id:
            update_data = {"title": "Updated Test Stream", "description": "Updated description"}
            success, _ = self.run_test("Update Stream", "PUT", f"streams/{stream_id}", 200, update_data)
            if not success:
                return False
        
        return True

    def test_live_functionality(self):
        """Test go live and go offline functionality"""
        print("\n🔴 Testing Live Functionality...")
        
        # Create channel and stream first
        channel_data = {
            "name": f"Live Test Channel {datetime.now().strftime('%H%M%S')}",
            "description": "Channel for live testing"
        }
        success, channel = self.run_test("Create Channel for Live Test", "POST", "channels", 200, channel_data)
        if not success:
            return False
        
        channel_id = channel.get('id')
        if channel_id:
            self.created_resources['channels'].append(channel_id)
        
        stream_data = {
            "title": f"Live Test Stream {datetime.now().strftime('%H%M%S')}",
            "description": "Stream for live testing",
            "channel_id": channel_id
        }
        success, stream = self.run_test("Create Stream for Live Test", "POST", "streams", 200, stream_data)
        if not success:
            return False
        
        stream_id = stream.get('id')
        if stream_id:
            self.created_resources['streams'].append(stream_id)
        
        # Go live
        success, live_stream = self.run_test("Go Live", "POST", f"streams/{stream_id}/go-live", 200)
        if not success:
            return False
        
        # Verify stream is live
        if live_stream.get('is_live'):
            print("✅ Stream is now live")
        else:
            print("❌ Stream should be live but isn't")
            return False
        
        # Go offline
        success, offline_stream = self.run_test("Go Offline", "POST", f"streams/{stream_id}/go-offline", 200)
        if not success:
            return False
        
        # Verify stream is offline
        if not offline_stream.get('is_live'):
            print("✅ Stream is now offline")
        else:
            print("❌ Stream should be offline but isn't")
            return False
        
        return True

    def test_chat_functionality(self):
        """Test chat functionality"""
        print("\n💬 Testing Chat Functionality...")
        
        # Create a stream first
        channel_data = {
            "name": f"Chat Test Channel {datetime.now().strftime('%H%M%S')}",
            "description": "Channel for chat testing"
        }
        success, channel = self.run_test("Create Channel for Chat", "POST", "channels", 200, channel_data)
        if not success:
            return False
        
        channel_id = channel.get('id')
        if channel_id:
            self.created_resources['channels'].append(channel_id)
        
        stream_data = {
            "title": f"Chat Test Stream {datetime.now().strftime('%H%M%S')}",
            "description": "Stream for chat testing",
            "channel_id": channel_id
        }
        success, stream = self.run_test("Create Stream for Chat", "POST", "streams", 200, stream_data)
        if not success:
            return False
        
        stream_id = stream.get('id')
        if stream_id:
            self.created_resources['streams'].append(stream_id)
        
        # Send chat message
        chat_data = {
            "stream_id": stream_id,
            "username": "TestUser",
            "message": "Hello from test!",
            "avatar_url": ""
        }
        success, message = self.run_test("Send Chat Message", "POST", "chat", 200, chat_data)
        if not success:
            return False
        
        # Get chat messages
        success, messages = self.run_test("Get Chat Messages", "GET", f"chat/{stream_id}", 200)
        if not success:
            return False
        
        return True

    def test_recordings_crud(self):
        """Test recordings CRUD operations"""
        print("\n📹 Testing Recordings CRUD...")
        
        # Create channel and stream first
        channel_data = {
            "name": f"Recording Test Channel {datetime.now().strftime('%H%M%S')}",
            "description": "Channel for recording testing"
        }
        success, channel = self.run_test("Create Channel for Recording", "POST", "channels", 200, channel_data)
        if not success:
            return False
        
        channel_id = channel.get('id')
        if channel_id:
            self.created_resources['channels'].append(channel_id)
        
        stream_data = {
            "title": f"Recording Test Stream {datetime.now().strftime('%H%M%S')}",
            "description": "Stream for recording testing",
            "channel_id": channel_id
        }
        success, stream = self.run_test("Create Stream for Recording", "POST", "streams", 200, stream_data)
        if not success:
            return False
        
        stream_id = stream.get('id')
        if stream_id:
            self.created_resources['streams'].append(stream_id)
        
        # Create recording
        recording_data = {
            "stream_id": stream_id,
            "channel_id": channel_id,
            "title": f"Test Recording {datetime.now().strftime('%H%M%S')}",
            "description": "Test recording description",
            "thumbnail_url": "https://example.com/thumb.jpg",
            "video_url": "https://example.com/video.mp4",
            "duration": 3600
        }
        success, recording = self.run_test("Create Recording", "POST", "recordings", 200, recording_data)
        if not success:
            return False
        
        recording_id = recording.get('id')
        if recording_id:
            self.created_resources['recordings'].append(recording_id)
        
        # Get all recordings
        success, recordings = self.run_test("Get All Recordings", "GET", "recordings", 200)
        if not success:
            return False
        
        # Get recordings by channel
        if channel_id:
            success, _ = self.run_test("Get Recordings by Channel", "GET", "recordings", 200, params={"channel_id": channel_id})
            if not success:
                return False
        
        # Get specific recording
        if recording_id:
            success, _ = self.run_test("Get Recording by ID", "GET", f"recordings/{recording_id}", 200)
            if not success:
                return False
        
        return True

    def test_notifications(self):
        """Test notifications functionality"""
        print("\n🔔 Testing Notifications...")
        
        # Get all notifications
        success, notifications = self.run_test("Get All Notifications", "GET", "notifications", 200)
        if not success:
            return False
        
        # Get unread notifications
        success, unread = self.run_test("Get Unread Notifications", "GET", "notifications", 200, params={"unread_only": True})
        if not success:
            return False
        
        # Mark all as read
        success, _ = self.run_test("Mark All Notifications Read", "POST", "notifications/read-all", 200)
        if not success:
            return False
        
        return True

    def cleanup_resources(self):
        """Clean up created test resources"""
        print("\n🧹 Cleaning up test resources...")
        
        # Delete recordings
        for recording_id in self.created_resources['recordings']:
            self.run_test(f"Delete Recording {recording_id}", "DELETE", f"recordings/{recording_id}", 200)
        
        # Delete streams
        for stream_id in self.created_resources['streams']:
            self.run_test(f"Delete Stream {stream_id}", "DELETE", f"streams/{stream_id}", 200)
        
        # Delete channels
        for channel_id in self.created_resources['channels']:
            self.run_test(f"Delete Channel {channel_id}", "DELETE", f"channels/{channel_id}", 200)

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting Live Streaming Platform API Tests...")
        print(f"Testing against: {self.base_url}")
        
        try:
            # Basic connectivity
            if not self.test_root_endpoint()[0]:
                print("❌ Root endpoint failed, stopping tests")
                return False
            
            if not self.test_stats_endpoint()[0]:
                print("❌ Stats endpoint failed, stopping tests")
                return False
            
            # Core functionality tests
            if not self.test_channel_crud():
                print("❌ Channel CRUD tests failed")
                return False
            
            if not self.test_stream_crud():
                print("❌ Stream CRUD tests failed")
                return False
            
            if not self.test_live_functionality():
                print("❌ Live functionality tests failed")
                return False
            
            if not self.test_chat_functionality():
                print("❌ Chat functionality tests failed")
                return False
            
            if not self.test_recordings_crud():
                print("❌ Recordings CRUD tests failed")
                return False
            
            if not self.test_notifications():
                print("❌ Notifications tests failed")
                return False
            
            return True
            
        finally:
            # Always cleanup
            self.cleanup_resources()

def main():
    tester = LiveStreamAPITester()
    
    success = tester.run_all_tests()
    
    # Print results
    print(f"\n📊 Test Results:")
    print(f"   Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"   Success rate: {(tester.tests_passed/tester.tests_run)*100:.1f}%")
    
    if success and tester.tests_passed == tester.tests_run:
        print("🎉 All tests passed!")
        return 0
    else:
        print("❌ Some tests failed")
        return 1

if __name__ == "__main__":
    sys.exit(main())