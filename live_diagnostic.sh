#!/bin/bash

echo "🧪 Starting Live Upload Diagnostics..."

UPLOAD_URL="https://distinkt.co/api/directors/999/photo"  # Replace with a real ID
TEST_IMAGE_URL="https://upload.wikimedia.org/wikipedia/commons/thumb/4/47/PNG_transparency_demonstration_1.png/300px-PNG_transparency_demonstration_1.png"
TMP_FILE="test_upload.jpg"

echo "📥 Downloading test image from Wikimedia..."
curl -L -s -o "$TMP_FILE" "$TEST_IMAGE_URL"

if [[ ! -f "$TMP_FILE" ]]; then
  echo "❌ Failed to download test image"
  exit 1
fi

echo "📤 Uploading image to $UPLOAD_URL"
RESPONSE=$(curl -s -w "\nHTTP_STATUS:%{http_code}\n" -X POST "$UPLOAD_URL" \
  -F "photo=@$TMP_FILE" \
  -H "Content-Type: multipart/form-data" \
  --cookie "connect.sid=fake-session-id")

HTTP_CODE=$(echo "$RESPONSE" | grep HTTP_STATUS | cut -d: -f2)
BODY=$(echo "$RESPONSE" | sed '/HTTP_STATUS:/d')

echo "📄 Response Status: $HTTP_CODE"
echo "📄 Response Body:"
echo "$BODY"

echo "🧹 Cleaning up..."
rm -f "$TMP_FILE"

echo "✅ Done"
