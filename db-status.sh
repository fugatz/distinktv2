#!/bin/bash

# Quick Drizzle Status Check
# Usage: ./db-status.sh

echo "🏥 QUICK DRIZZLE STATUS CHECK"
echo "============================="

echo ""
echo "📊 Database Connection Test:"
timeout 10s npx drizzle-kit pull --config=drizzle.config.ts 2>/dev/null | tail -10

echo ""
echo "🔄 Schema Status:"
timeout 5s npx drizzle-kit generate --config=drizzle.config.ts 2>/dev/null | head -5 || echo "⚠️  Schema drift detected - requires user input"

echo ""
echo "📋 Available Commands:"
echo "  npm run db:push     - Apply schema changes"
echo "  node drizzle-health-check.js - Full health report"
echo "  ./db-status.sh      - Quick status check (this script)"