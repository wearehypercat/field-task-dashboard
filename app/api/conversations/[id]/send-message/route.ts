import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { getValidHighLevelToken } from '@/lib/highlevel-token-refresh'
import { createHighLevelService } from '@/lib/highlevel-client'
import { toCamelCase, toSnakeCase } from '@/lib/case-converter'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: conversationId } = await params
    const body = await request.json()
    const { message, type = 'SMS' } = body

    if (!message?.trim()) {
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    // Get conversation from database
    const { data: conversation, error: convError } = await supabase
      .from('conversations')
      .select('*')
      .eq('id', conversationId)
      .single()

    if (convError || !conversation) {
      return NextResponse.json({ error: 'Conversation not found' }, { status: 404 })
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
    const ghl = createHighLevelService(locationId)

    // Get customer's HighLevel contact ID
    let highLevelContactId = null

    if (conversation.customer_id) {
      const { data: customer } = await supabase
        .from('customers')
        .select('highlevel_contact_id')
        .eq('id', conversation.customer_id)
        .single()

      highLevelContactId = customer?.highlevel_contact_id
    }

    if (!highLevelContactId && !conversation.highlevel_conversation_id) {
      return NextResponse.json({
        error: 'Cannot send message - no HighLevel contact or conversation ID found'
      }, { status: 400 })
    }

    // Send message via HighLevel
    const ghlResponse = await ghl.sendMessage({
      conversationId: conversation.highlevel_conversation_id,
      contactId: highLevelContactId,
      type,
      message: message.trim()
    })

    // Save message to local database
    const messageData = {
      conversation_id: conversationId,
      organization_id: conversation.organization_id,
      sender_name: 'Support Team', // TODO: Get from current user
      sender_type: 'team',
      content: message.trim(),
      message_type: type.toLowerCase(),
      is_outbound: true,
      highlevel_message_id: ghlResponse?.messageId || null,
    }

    const { data: savedMessage, error: msgError } = await supabase
      .from('messages')
      .insert([toSnakeCase(messageData)])
      .select()
      .single()

    if (msgError) throw msgError

    // Update conversation's last_message_at
    await supabase
      .from('conversations')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', conversationId)

    return NextResponse.json({
      success: true,
      message: toCamelCase(savedMessage),
      highLevelResponse: ghlResponse
    })

  } catch (error: any) {
    console.error('Error sending message via HighLevel:', error)
    return NextResponse.json({
      error: error.message || 'Failed to send message'
    }, { status: 500 })
  }
}
