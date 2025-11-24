"use client";

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useHighLevel } from '@/hooks/use-highlevel';
import { RefreshCw, Cloud, Users, Briefcase, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface HighLevelSyncCardProps {
  locationId?: string;
}

export function HighLevelSyncCard({ locationId }: HighLevelSyncCardProps) {
  const [manualSync, setManualSync] = useState(false);
  
  const {
    jobs,
    customers,
    isLoading,
    error,
    performFullSync,
    lastSyncTime,
  } = useHighLevel({
    locationId,
    autoSync: false, // Set to true for automatic syncing
    syncInterval: 300000, // 5 minutes
  });

  const handleManualSync = async () => {
    setManualSync(true);
    try {
      await performFullSync();
    } finally {
      setManualSync(false);
    }
  };

  const isLoadingOrSyncing = isLoading || manualSync;

  return (
    <Card className="w-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Cloud className="h-5 w-5 text-blue-600" />
            <CardTitle className="text-lg">HighLevel Integration</CardTitle>
          </div>
          <Badge variant="outline" className="text-xs">
            {error ? 'Error' : 'Connected'}
          </Badge>
        </div>
        <CardDescription>
          Sync contacts and opportunities from your HighLevel account
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {error}
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Users className="h-4 w-4 text-blue-600" />
              <span className="text-sm font-medium">Customers</span>
            </div>
            <p className="text-2xl font-bold">{customers.length}</p>
            <p className="text-xs text-muted-foreground">Synced from HighLevel</p>
          </div>

          <div className="space-y-1">
            <div className="flex items-center space-x-2">
              <Briefcase className="h-4 w-4 text-green-600" />
              <span className="text-sm font-medium">Opportunities</span>
            </div>
            <p className="text-2xl font-bold">{jobs.length}</p>
            <p className="text-xs text-muted-foreground">Converted to jobs</p>
          </div>
        </div>

        <Separator />

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <p className="text-sm font-medium">Sync Status</p>
              <div className="flex items-center space-x-2">
                {lastSyncTime ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="text-xs text-muted-foreground">
                      Last synced: {lastSyncTime.toLocaleTimeString()}
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-4 w-4 text-yellow-600" />
                    <span className="text-xs text-muted-foreground">
                      Not synced yet
                    </span>
                  </>
                )}
              </div>
            </div>

            <Button
              onClick={handleManualSync}
              disabled={isLoadingOrSyncing}
              size="sm"
              variant="outline"
              className="flex items-center space-x-2"
            >
              <RefreshCw className={`h-4 w-4 ${isLoadingOrSyncing ? 'animate-spin' : ''}`} />
              <span>{isLoadingOrSyncing ? 'Syncing...' : 'Sync Now'}</span>
            </Button>
          </div>
        </div>

        {lastSyncTime && (jobs.length > 0 || customers.length > 0) && (
          <div className="pt-2">
            <p className="text-xs text-muted-foreground">
              Latest sync brought in {customers.length} contacts and {jobs.length} opportunities.
              {locationId && ` Location ID: ${locationId}`}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default HighLevelSyncCard;
