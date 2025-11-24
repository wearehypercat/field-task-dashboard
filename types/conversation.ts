export type ConversationStatus = 'active' | 'resolved' | 'pending' | 'archived'

export type SenderType = 'customer' | 'team' | 'system'

export type MessageType = 'text' | 'system' | 'attachment' | 'sms' | 'email'

export interface Conversation {
  id: string
  organizationId: string
  jobId?: string
  customerId: string
  customerName: string
  status: ConversationStatus
  unreadCount: number
  lastMessageAt?: string
  highlevelConversationId?: string
  createdAt: string
  updatedAt: string
}

export interface Message {
  id: string
  organizationId: string
  conversationId: string
  senderName: string
  senderType: SenderType
  content: string
  messageType: MessageType
  isOutbound: boolean
  highlevelMessageId?: string
  attachments?: Array<{
    name: string
    url: string
    type: string
    size: number
  }>
  createdAt: string
}

export interface ConversationWithMessages extends Conversation {
  messages: Message[]
  lastMessage?: string
}
