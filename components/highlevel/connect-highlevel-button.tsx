"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export function ConnectHighLevelButton() {
  const handleConnect = () => {
    // Redirect to OAuth start endpoint
    window.location.href = '/api/crm/oauth/start'
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Connect to HighLevel</CardTitle>
        <CardDescription>
          Sync your contacts and opportunities from HighLevel
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button onClick={handleConnect}>
          Connect HighLevel Account
        </Button>
      </CardContent>
    </Card>
  )
}
