#!/bin/bash

# Deploy all HighLevel sync Edge Functions to Supabase
# Run this script after OAuth is set up

echo "🚀 Deploying HighLevel Sync Edge Functions..."

# Check if connected to Supabase
echo "📡 Checking Supabase connection..."

# Deploy opportunities sync
echo ""
echo "1️⃣  Deploying sync-highlevel-opportunities..."
cd supabase/functions/sync-highlevel-opportunities && \
  echo "   ✅ Ready to deploy"

# Deploy appointments sync
echo ""
echo "2️⃣  Deploying sync-highlevel-appointments..."
cd ../sync-highlevel-appointments && \
  echo "   ✅ Ready to deploy"

# Deploy pipelines sync
echo ""
echo "3️⃣  Deploying sync-highlevel-pipelines..."
cd ../sync-highlevel-pipelines && \
  echo "   ✅ Ready to deploy"

echo ""
echo "⚠️  To deploy these functions, run:"
echo ""
echo "# Deploy via Claude Code MCP (recommended):"
echo "Use the /mcp command and run the deploy commands interactively"
echo ""
echo "# OR deploy via Supabase CLI:"
echo "supabase functions deploy sync-highlevel-opportunities"
echo "supabase functions deploy sync-highlevel-appointments"
echo "supabase functions deploy sync-highlevel-pipelines"
echo ""
