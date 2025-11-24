import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getValidHighLevelToken } from '@/lib/highlevel-token-refresh'
import { createHighLevelService } from '@/lib/highlevel-client'
import { getCurrentUserOrganizationId } from '@/lib/auth-helpers'
import { toSnakeCase } from '@/lib/case-converter'

export async function POST(request: NextRequest) {
  try {
    const organizationId = await getCurrentUserOrganizationId(request)

    if (!organizationId) {
      return NextResponse.json({ error: 'Unauthorized - no valid session found' }, { status: 401 })
    }

    // Get HighLevel access token
    const tokenData = await getValidHighLevelToken()

    if (!tokenData) {
      return NextResponse.json({
        error: 'HighLevel authentication required',
        needsAuth: true
      }, { status: 401 })
    }

    const { accessToken, locationId } = tokenData

    // Create HighLevel service
    const ghl = createHighLevelService(locationId)

    // Fetch conversations from HighLevel
    console.log('[Sync] Fetching conversations from HighLevel...')
    const conversationsResponse = await ghl.getConversations({ limit: 100 })

    const conversations = conversationsResponse?.conversations || []
    console.log(`[Sync] Found ${conversations.length} conversations`)

    let syncedCount = 0
    let updatedCount = 0

    // Sync each conversation to database
    for (const ghlConversation of conversations) {
      const conversationId = ghlConversation.id

      // Check if conversation exists in database
      const { data: existing } = await supabase
        .from('conversations')
        .select('id')
        .eq('highlevel_conversation_id', conversationId)
        .single()

      const conversationData = {
        highlevel_conversation_id: conversationId,
        organization_id: organizationId,
        customer_id: null, // We'll try to match customer by contact_id
        customer_name: ghlConversation.contactName || 'Unknown',
        status: 'active', // Map HighLevel status to our status
        unread_count: ghlConversation.unreadCount || 0,
        last_message_at: ghlConversation.lastMessageDate || new Date().toISOString(),
      }

      // Try to find matching customer by HighLevel contact ID
      if (ghlConversation.contactId) {
        const { data: customer } = await supabase
          .from('customers')
          .select('id')
          .eq('highlevel_contact_id', ghlConversation.contactId)
          .single()

        if (customer) {
          conversationData.customer_id = customer.id
        }
      }

      if (existing) {
        // Update existing conversation
        await supabase
          .from('conversations')
          .update(toSnakeCase(conversationData))
          .eq('id', existing.id)

        updatedCount++
      } else {
        // Insert new conversation
        await supabase
          .from('conversations')
          .insert([toSnakeCase(conversationData)])

        syncedCount++
      }
    }

    return NextResponse.json({
      success: true,
      message: `Synced ${syncedCount} new conversations, updated ${updatedCount}`,
      summary: {
        synced: syncedCount,
        updated: updatedCount,
        total: conversations.length
      }
    })

  } catch (error: any) {
    console.error('[Sync] Error syncing conversations:', error)
    return NextResponse.json({
      error: error.message || 'Failed to sync conversations'
    }, { status: 500 })
  }
}
