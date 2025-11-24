'use client'

import { useHighLevelAuth } from '@/contexts/highlevel-auth-context'
import { Button } from '@/components/ui/button'
import { Loader2, RefreshCw, CheckCircle2, XCircle, Cloud } from 'lucide-react'
import { useState } from 'react'
import { useToast } from '@/hooks/use-toast'

export function SyncStatus() {
  const { authenticated, loading, organization, syncing, lastSync, triggerSync } = useHighLevelAuth()
  const { toast } = useToast()
  const [localSyncing, setLocalSyncing] = useState(false)

  const handleSync = async () => {
    setLocalSyncing(true)
    const result = await triggerSync()

    if (result.success) {
      toast({
        title: 'Sync Complete',
        description: result.summary
          ? `Synced ${result.summary.contacts} contacts, ${result.summary.opportunities} opportunities, ${result.summary.appointments} appointments, and ${result.summary.pipelines} pipelines`
          : result.message,
      })
    } else {
      toast({
        title: 'Sync Failed',
        description: result.message,
        variant: 'destructive',
      })
    }

    setLocalSyncing(false)
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>Loading...</span>
      </div>
    )
  }

  if (!authenticated) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <XCircle className="h-4 w-4 text-red-500" />
        <span>Not connected to HighLevel</span>
      </div>
    )
  }

  const isSyncing = syncing || localSyncing

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2 text-sm">
        <Cloud className="h-4 w-4 text-blue-500" />
        <span className="text-muted-foreground">
          {organization?.name || 'Connected'}
        </span>
      </div>

      {lastSync && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <CheckCircle2 className="h-4 w-4 text-green-500" />
          <span>
            Last sync: {new Date(lastSync).toLocaleTimeString()}
          </span>
        </div>
      )}

      <Button
        variant="outline"
        size="sm"
        onClick={handleSync}
        disabled={isSyncing}
      >
        {isSyncing ? (
          <>
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Syncing...
          </>
        ) : (
          <>
            <RefreshCw className="mr-2 h-4 w-4" />
            Sync Now
          </>
        )}
      </Button>
    </div>
  )
}
