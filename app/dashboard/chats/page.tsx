"use client"

import { useState, useEffect } from "react"
import { MessageSquare, Search, Send, Phone, Video, MoreHorizontal, User, Plus, UserSearch, Hash, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Avatar } from "@/components/ui/avatar"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useApp } from "@/contexts/app-context"
import { format } from "date-fns"
import { Message } from "@/types/conversation"

export default function ChatsPage() {
  const router = useRouter()
  const { conversations, customers, jobs, sendMessage, updateConversation, addConversation, markConversationAsRead } = useApp()
  const [selectedChat, setSelectedChat] = useState<string | null>(null)
  const [newMessage, setNewMessage] = useState("")
  const [searchQuery, setSearchQuery] = useState("")
  const [isAddChatOpen, setIsAddChatOpen] = useState(false)
  const [customerSearchQuery, setCustomerSearchQuery] = useState("")
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoadingMessages, setIsLoadingMessages] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)

  // Fetch messages when a chat is selected
  useEffect(() => {
    if (!selectedChat) {
      setMessages([])
      return
    }

    async function fetchMessages() {
      setIsLoadingMessages(true)
      try {
        const response = await fetch(`/api/conversations/${selectedChat}/messages`)
        if (!response.ok) throw new Error('Failed to fetch messages')
        const data = await response.json()
        setMessages(data)

        // Mark conversation as read when opening it
        const conversation = conversations.find(c => c.id === selectedChat)
        if (conversation && conversation.unreadCount > 0) {
          await markConversationAsRead(selectedChat)
        }
      } catch (error) {
        console.error('Error fetching messages:', error)
        toast.error('Failed to load messages')
      } finally {
        setIsLoadingMessages(false)
      }
    }

    fetchMessages()
  }, [selectedChat, conversations, markConversationAsRead])

  const filteredChats = conversations.filter(chat =>
    chat.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (chat.jobId && chat.jobId.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedChat) return

    try {
      // Send message via HighLevel
      const response = await fetch(`/api/conversations/${selectedChat}/send-message`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: newMessage.trim(),
          type: 'SMS'
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Failed to send message')
      }

      // Refresh messages
      const messagesResponse = await fetch(`/api/conversations/${selectedChat}/messages`)
      if (messagesResponse.ok) {
        const data = await messagesResponse.json()
        setMessages(data)
      }

      setNewMessage("")
      toast.success("Message sent via HighLevel")
    } catch (error: any) {
      console.error('Error sending message:', error)
      toast.error(error.message || "Failed to send message")
    }
  }

  const handleSyncConversations = async () => {
    setIsSyncing(true)
    try {
      const response = await fetch('/api/conversations/sync', {
        method: 'POST'
      })

      if (!response.ok) {
        const error = await response.json()
        if (error.needsAuth) {
          toast.error('Please connect to HighLevel first')
        } else {
          throw new Error(error.error || 'Sync failed')
        }
        return
      }

      const result = await response.json()
      toast.success(result.message || 'Conversations synced successfully')

      // Refresh conversations list
      window.location.reload()
    } catch (error: any) {
      console.error('Error syncing conversations:', error)
      toast.error(error.message || 'Failed to sync conversations')
    } finally {
      setIsSyncing(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-500"
      case "pending": return "bg-yellow-500"
      case "resolved": return "bg-gray-400"
      case "archived": return "bg-gray-400"
      default: return "bg-gray-400"
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "active": return "Active"
      case "pending": return "Pending"
      case "resolved": return "Resolved"
      case "archived": return "Archived"
      default: return "Unknown"
    }
  }

  const handleMarkAsResolved = async () => {
    if (!selectedChat) return

    try {
      await updateConversation(selectedChat, { status: "resolved" })
      toast.success('Chat marked as resolved')
    } catch (error) {
      toast.error('Failed to update chat status')
    }
  }

  const handleArchiveChat = async () => {
    if (!selectedChat) return

    try {
      await updateConversation(selectedChat, { status: "archived" })
      toast.success('Chat archived')
      setSelectedChat(null)
    } catch (error) {
      toast.error('Failed to archive chat')
    }
  }

  const handleStartNewChat = async (customerId: string, customerName: string) => {
    try {
      await addConversation({
        customerId,
        customerName,
        status: "active",
        unreadCount: 0,
      })

      toast.success(`Started new chat with ${customerName}`)
      setIsAddChatOpen(false)
      setCustomerSearchQuery("")
    } catch (error) {
      console.error('Error creating conversation:', error)
      toast.error("Failed to start new chat")
    }
  }

  const selectedConversation = conversations.find(c => c.id === selectedChat)

  return (
    <div className="flex h-[calc(100vh-8rem)] bg-background">
      {/* Chat List Sidebar */}
      <div className="w-80 border-r border-border">
        <div className="p-4 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-6 w-6" />
              <h1 className="text-xl font-semibold">Customer Chats</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={handleSyncConversations}
                disabled={isSyncing}
              >
                <RefreshCw className={`h-4 w-4 mr-1 ${isSyncing ? 'animate-spin' : ''}`} />
                Sync from HighLevel
              </Button>
              <Button
                size="sm"
                onClick={() => setIsAddChatOpen(true)}
              >
                <Plus className="h-4 w-4 mr-1" />
                New Chat
              </Button>
            </div>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>

        <ScrollArea className="flex-1 p-2">
          <div className="space-y-1">
            {filteredChats.map((chat) => (
              <Card
                key={chat.id}
                className={`p-3 cursor-pointer transition-colors ${
                  selectedChat === chat.id
                    ? "bg-muted border-primary"
                    : "hover:bg-muted/50"
                }`}
                onClick={() => setSelectedChat(chat.id)}
              >
                <div className="flex items-start gap-3">
                  <div className="relative">
                    <Avatar className="h-10 w-10">
                      <div className="w-full h-full bg-primary/10 flex items-center justify-center">
                        <User className="h-5 w-5 text-primary" />
                      </div>
                    </Avatar>
                    <div className={`absolute -bottom-1 -right-1 w-3 h-3 rounded-full ${getStatusColor(chat.status)} border-2 border-background`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h3 className="font-medium text-sm truncate">
                        {chat.customerName}
                      </h3>
                      <div className="flex items-center gap-1">
                        {chat.unreadCount > 0 && (
                          <Badge variant="destructive" className="text-xs px-1.5 py-0.5 min-w-[1.25rem] h-5">
                            {chat.unreadCount}
                          </Badge>
                        )}
                        {chat.lastMessageAt && (
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(chat.lastMessageAt), "HH:mm")}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      {chat.jobId && (
                        <Badge variant="outline" className="text-xs">
                          <Hash className="h-3 w-3 mr-1" />
                          {chat.jobId}
                        </Badge>
                      )}
                      <Badge variant="outline" className="text-xs">
                        {getStatusText(chat.status)}
                      </Badge>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Chat Content */}
      <div className="flex-1 flex flex-col">
        {selectedChat && selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar className="h-10 w-10">
                    <div className="w-full h-full bg-primary/10 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                  </Avatar>
                  <div>
                    <h2 className="font-semibold">
                      {selectedConversation.customerName}
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      {selectedConversation.jobId && (
                        <>Job: {selectedConversation.jobId}</>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm">
                    <Phone className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="sm">
                    <Video className="h-4 w-4" />
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => {
                        if (selectedConversation.jobId) {
                          router.push(`/dashboard/jobs/${selectedConversation.jobId}`)
                        } else {
                          toast.error('No job associated with this chat')
                        }
                      }}>View Job Details</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => {
                        const customer = customers.find(c => c.id === selectedConversation.customerId)
                        if (customer) {
                          router.push(`/dashboard/customers`)
                          toast.success(`Opening ${customer.name}'s profile`)
                        } else {
                          toast.error('Customer not found')
                        }
                      }}>Customer Profile</DropdownMenuItem>
                      <DropdownMenuItem onClick={handleMarkAsResolved}>
                        Mark as Resolved
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleArchiveChat}>
                        Archive Chat
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {isLoadingMessages ? (
                  <div className="flex items-center justify-center p-4">
                    <p className="text-muted-foreground">Loading messages...</p>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex items-center justify-center p-4">
                    <p className="text-muted-foreground">No messages yet. Start the conversation!</p>
                  </div>
                ) : (
                  messages.map((message) => {
                    const isOwnMessage = message.senderType === "team"
                    return (
                      <div
                        key={message.id}
                        className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                      >
                        <div className={`flex gap-2 max-w-[70%] ${isOwnMessage ? "flex-row-reverse" : ""}`}>
                          <Avatar className="h-8 w-8 flex-shrink-0">
                            <div className="w-full h-full bg-primary/10 flex items-center justify-center">
                              <User className="h-4 w-4 text-primary" />
                            </div>
                          </Avatar>

                          <div
                            className={`rounded-lg p-3 ${
                              isOwnMessage
                                ? "bg-primary text-primary-foreground"
                                : "bg-muted"
                            }`}
                          >
                            <p className="text-sm">{message.content}</p>
                            <p
                              className={`text-xs mt-1 ${
                                isOwnMessage
                                  ? "text-primary-foreground/70"
                                  : "text-muted-foreground"
                              }`}
                            >
                              {format(new Date(message.createdAt), "HH:mm")}
                            </p>
                          </div>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </ScrollArea>

            {/* Message Input */}
            <div className="p-4 border-t border-border">
              <div className="flex items-center gap-2">
                <Input
                  placeholder="Type your message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={handleKeyPress}
                  className="flex-1"
                />
                <Button onClick={handleSendMessage} disabled={!newMessage.trim()}>
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          /* No Chat Selected */
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageSquare className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">Select a conversation</h3>
              <p className="text-muted-foreground">
                Choose a conversation from the sidebar to start chatting with customers
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Add Chat Dialog */}
      <Dialog open={isAddChatOpen} onOpenChange={setIsAddChatOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Start New Conversation</DialogTitle>
            <DialogDescription>
              Search for a customer to start a new chat conversation.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="relative">
              <UserSearch className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search customers..."
                value={customerSearchQuery}
                onChange={(e) => setCustomerSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            <ScrollArea className="h-[300px]">
              <div className="space-y-2">
                {customers
                  .filter(customer =>
                    customer.name.toLowerCase().includes(customerSearchQuery.toLowerCase()) ||
                    customer.email.toLowerCase().includes(customerSearchQuery.toLowerCase())
                  )
                  .map((customer) => (
                    <Card
                      key={customer.id}
                      className="p-3 cursor-pointer hover:bg-muted/50 transition-colors"
                      onClick={() => handleStartNewChat(customer.id, customer.name)}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{customer.name}</p>
                          <p className="text-sm text-muted-foreground">{customer.email}</p>
                        </div>
                        <Badge variant="outline">{customer.type}</Badge>
                      </div>
                    </Card>
                  ))
                }
              </div>
            </ScrollArea>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
