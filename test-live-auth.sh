#!/bin/bash

# === SETUP ===
API_BASE="https://distinkt.co"
LOGIN_EMAIL="testuser@example.com"
LOGIN_PASSWORD="testpassword123"
COOKIE_FILE="/tmp/distinkt-session.txt"

echo "🧪 Starting authentication + session test for $API_BASE"

# === 1. LOGIN ===
echo "🔐 Logging in..."
curl -s -X POST "$API_BASE/api/login" \
  -H "Content-Type: application/json" \
  -c "$COOKIE_FILE" \
  -d "{\"email\":\"$LOGIN_EMAIL\",\"password\":\"$LOGIN_PASSWORD\"}" \
  | jq

# === 2. INSPECT DEBUG SESSION ===
echo -e "\n🔎 Fetching /api/debug-session..."
curl -s "$API_BASE/api/debug-session" \
  -b "$COOKIE_FILE" \
  | jq

# === 3. FETCH /api/me ===
echo -e "\n👤 Verifying /api/me..."
curl -s "$API_BASE/api/me" \
  -b "$COOKIE_FILE" \
  | jq

# === 4. TEST SESSION PERSISTENCE ===
echo -e "\n⏳ Testing session persistence (waiting 5 seconds)..."
sleep 5
curl -s "$API_BASE/api/me" \
  -b "$COOKIE_FILE" \
  | jq

# === 5. TEST LOCAL ENVIRONMENT ===
echo -e "\n🏠 Testing local environment for comparison..."
echo "Local login attempt:"
curl -s -X POST "http://localhost:5000/api/login" \
  -H "Content-Type: application/json" \
  -c "/tmp/local-session.txt" \
  -d "{\"email\":\"$LOGIN_EMAIL\",\"password\":\"$LOGIN_PASSWORD\"}" \
  | jq

echo -e "\nLocal /api/me:"
curl -s "http://localhost:5000/api/me" \
  -b "/tmp/local-session.txt" \
  | jq

# === CLEANUP ===
rm -f "$COOKIE_FILE" "/tmp/local-session.txt"
echo -e "\n✅ Test completed"