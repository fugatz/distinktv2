#!/bin/bash

echo "🚀 Quick Email Test Script"
echo "=========================="

# Login as admin
echo "1. Logging in as admin..."
curl -X POST http://localhost:5000/api/login \
  -H "Content-Type: application/json" \
  -c test_cookies.txt \
  -d '{"email":"admin@distinkt.co","password":"Admin1234!"}' \
  -s -o login_response.json

# Check if login was successful
if grep -q '"success"' login_response.json; then
    echo "   ✅ Login successful"
else
    echo "   ❌ Login failed"
    cat login_response.json
    exit 1
fi

# Send test email notification
echo ""
echo "2. Sending test email notification..."
response=$(curl -X POST http://localhost:5000/api/notifications/test \
  -H "Content-Type: application/json" \
  -b test_cookies.txt \
  -d '{
    "title": "🧪 Email Test - Distinkt.co Platform", 
    "message": "This is a test email notification from your talent management platform. If you receive this email, the OneSignal email integration is working correctly! Please check your email inbox at admin@distinkt.co.",
    "email": "admin@distinkt.co",
    "url": "https://distinkt.co/admin/dashboard"
  }' \
  -s)

echo "   📧 Response: $response"

# Check if notification was sent
if echo "$response" | grep -q '"success"'; then
    echo "   ✅ Email notification sent successfully!"
    echo ""
    echo "📬 Check your email:"
    echo "   • Email: admin@distinkt.co"
    echo "   • Subject: 🧪 Email Test - Distinkt.co Platform"  
    echo "   • Check both inbox and spam/junk folders"
    echo ""
    echo "📋 If you receive the email, the OneSignal integration is working!"
else
    echo "   ❌ Email notification failed"
    echo "   📝 Error details: $response"
fi

# Test availability check notification
echo ""
echo "3. Testing availability check notification..."
availability_response=$(curl -X POST http://localhost:5000/api/notifications/send \
  -H "Content-Type: application/json" \
  -b test_cookies.txt \
  -d '{
    "userIds": [1],
    "title": "🎬 New Project Opportunity - Response Required",
    "message": "You have been matched with a new commercial project! A client is interested in working with you. Please review the project details and confirm your availability within 48 hours.",
    "url": "https://distinkt.co/director/projects/availability-check"
  }' \
  -s)

echo "   📧 Availability notification response: $availability_response"

if echo "$availability_response" | grep -q '"success"'; then
    echo "   ✅ Availability check email sent!"
else
    echo "   ❌ Availability check email failed"
fi

# Cleanup
rm -f login_response.json test_cookies.txt

echo ""
echo "🎉 Email test completed!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "💡 Next steps:"
echo "   1. Check admin@distinkt.co email inbox"
echo "   2. Verify OneSignal dashboard for delivery stats"
echo "   3. Test with real talent email addresses"