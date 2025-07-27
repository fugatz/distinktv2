#!/bin/bash

# Quick Drizzle Status Check
# Usage: ./db-status.sh

echo "🏥 QUICK DRIZZLE STATUS CHECK"
echo "============================="

echo ""
echo "📊 Database Tables & Columns:"
npx drizzle-kit pull --config=drizzle.config.ts 2>/dev/null | grep -E "\[✓\].*fetched"

echo ""
echo "🔄 Schema Alignment Status:"
timeout 5s npx drizzle-kit push --config=drizzle.config.ts 2>/dev/null || echo "⚠️  Schema drift detected - interactive prompt waiting"

echo ""
echo "📋 Available Commands:"
echo "  npm run db:push     - Apply schema changes"
echo "  node drizzle-health-check.js - Full health report"
echo "  ./db-status.sh      - Quick status check (this script)"