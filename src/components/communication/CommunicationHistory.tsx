
import { useState, useEffect, useCallback } from 'react';
import { useCRM } from '@/context/hooks';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { CommunicationTabs } from './CommunicationTabs';
import { RemarkHistory } from '../remarks/RemarkHistory';
import { HistoryEntry } from '@/types';
import { MessageSquare, History } from 'lucide-react';

interface CommunicationHistoryProps {
  entityId: string | number;
  entityType: 'lead' | 'customer';
  onRemarkAdded?: () => void;
}

export function CommunicationHistory({ entityId, entityType, onRemarkAdded }: CommunicationHistoryProps) {
  const { getCommunicationHistoryForEntity, users, leads, customers } = useCRM();
  const [activeTab, setActiveTab] = useState<'all' | 'calls' | 'emails' | 'remarks'>('all');
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [isRemarkHistoryOpen, setIsRemarkHistoryOpen] = useState(false);
  const { toast } = useToast();
  
  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const fetchedHistory = await getCommunicationHistoryForEntity(entityId, entityType);
      console.log('CommunicationHistory - fetchedHistory:', fetchedHistory);
      setHistory(fetchedHistory);
    } catch (err) {
      console.error("Failed to fetch communication history:", err);
      setError(err instanceof Error ? err.message : "Failed to load history");
      toast({ variant: 'destructive', title: 'Error loading history' });
      setHistory([]);
    } finally {
      setIsLoading(false);
    }
  }, [entityId, entityType, getCommunicationHistoryForEntity, toast]);

  useEffect(() => {
    if (entityId) {
      fetchHistory();
    } else {
      setHistory([]);
      setIsLoading(false);
    }
  }, [entityId, fetchHistory]);

  useEffect(() => {
    if (onRemarkAdded) {
      fetchHistory();
    }
  }, [onRemarkAdded, fetchHistory]);
  
  const filteredHistory: HistoryEntry[] = history.filter(item => {
    console.log('Filtering item:', item, 'activeTab:', activeTab);
    if (activeTab === 'all') return true;
    if (activeTab === 'calls') {
      // Show actual calls and call-type remarks
      const result = item.type === 'call' || (item.type === 'remark' && item.remarkType === 'call');
      console.log('Calls filter result:', result, 'item.type:', item.type, 'item.remarkType:', item.remarkType);
      return result;
    }
    if (activeTab === 'emails') {
      // Show actual emails and email-type remarks
      const result = item.type === 'email' || (item.type === 'remark' && item.remarkType === 'email');
      console.log('Emails filter result:', result, 'item.type:', item.type, 'item.remarkType:', item.remarkType);
      return result;
    }
    if (activeTab === 'remarks') {
      // Show remarks that are not call or email type
      const result = item.type === 'remark' && item.remarkType && !['call', 'email'].includes(item.remarkType);
      console.log('Remarks filter result:', result, 'item.type:', item.type, 'item.remarkType:', item.remarkType);
      return result;
    }
    return true;
  });
  
  const getUserNameById = (userId: string): string => {
    const user = users.find(user => user.id === userId);
    return user ? user.name : "Unknown";
  };
  
  const formatDuration = (seconds?: number) => {
    if (!seconds) return "N/A";
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const showEmailContent = (emailBody?: string) => {
    if (!emailBody) return;
    
    toast({
      title: "Email Content",
      description: emailBody,
    });
  };

  // Get entity name for the remark history
  const getEntityName = () => {
    if (entityType === 'lead') {
      const lead = leads.find(l => l.id === String(entityId));
      return lead?.name || 'Unknown Lead';
    } else {
      const customer = customers.find(c => c.id === String(entityId));
      return customer?.name || 'Unknown Customer';
    }
  };
  
  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Communication History
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsRemarkHistoryOpen(true)}
              className="flex items-center gap-2"
            >
              <History className="h-4 w-4" />
              View Remark History
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading && <p>Loading history...</p>}
          {error && <p className="text-destructive">Error: {error}</p>}
          {!isLoading && !error && (
            <CommunicationTabs
              activeTab={activeTab}
              filteredHistory={filteredHistory}
              onTabChange={(value) => setActiveTab(value as 'all' | 'calls' | 'emails' | 'remarks')}
              getUserName={getUserNameById}
              formatDuration={formatDuration}
              onShowEmailContent={showEmailContent}
            />
          )}
        </CardContent>
      </Card>

      <RemarkHistory
        isOpen={isRemarkHistoryOpen}
        onClose={() => setIsRemarkHistoryOpen(false)}
        entityId={entityId}
        entityType={entityType}
        entityName={getEntityName()}
      />
    </>
  );
}
