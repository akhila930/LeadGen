import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MessageSquare, History, User, Calendar, Clock } from 'lucide-react';
import { format, formatDistanceToNow } from 'date-fns';
import { RemarkTypeBadge } from './RemarkTypeBadge';

interface Remark {
  id: string;
  content: string;
  entityType: "lead" | "customer";
  entityId: string;
  entityName: string;
  createdAt: string;
  createdBy: {
    id: string;
    name: string;
  };
  remarkType?: 'call' | 'meeting' | 'personal' | 'follow_up' | 'general' | 'email' | 'whatsapp' | 'other';
}

interface EntityRemarkSummaryProps {
  entityType: 'lead' | 'customer';
  entityId: string;
  entityName: string;
  latestRemark: Remark;
  totalRemarks: number;
  allRemarks: Remark[];
}

export function EntityRemarkSummary({
  entityType,
  entityId,
  entityName,
  latestRemark,
  totalRemarks,
  allRemarks
}: EntityRemarkSummaryProps) {
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const formatDate = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return format(date, "PPp");
    } catch {
      return "Invalid date";
    }
  };

  const getTimeAgo = (dateString: string) => {
    try {
      const date = new Date(dateString);
      return formatDistanceToNow(date, { addSuffix: true });
    } catch {
      return "Unknown time";
    }
  };

  return (
    <>
      <Card className="hover:shadow-md transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Badge 
                variant={entityType === 'lead' ? 'default' : 'secondary'}
                className={entityType === 'lead' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}
              >
                {entityType === 'lead' ? 'Lead' : 'Customer'}
              </Badge>
              <CardTitle className="text-lg font-semibold">{entityName}</CardTitle>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="text-xs">
                {totalRemarks} remark{totalRemarks !== 1 ? 's' : ''}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsHistoryOpen(true)}
                className="flex items-center gap-1"
              >
                <History className="h-3 w-3" />
                View History
              </Button>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="pt-0">
          <div className="space-y-3">
            {/* Latest Remark */}
            <div className="bg-muted/50 rounded-lg p-3">
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <User className="h-3 w-3" />
                  <span>{latestRemark.createdBy.name}</span>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock className="h-3 w-3" />
                  <span>{getTimeAgo(latestRemark.createdAt)}</span>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <p className="text-sm leading-relaxed flex-1">{latestRemark.content}</p>
                {latestRemark.remarkType && (
                  <RemarkTypeBadge type={latestRemark.remarkType} />
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* History Dialog */}
      <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              Remark History for {entityName}
              <Badge 
                variant={entityType === 'lead' ? 'default' : 'secondary'}
                className={entityType === 'lead' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'}
              >
                {entityType === 'lead' ? 'Lead' : 'Customer'}
              </Badge>
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 overflow-y-auto space-y-4 pr-2">
            {allRemarks.map((remark, index) => (
              <div 
                key={remark.id} 
                className={`border rounded-lg p-4 ${index === 0 ? 'border-primary bg-primary/5' : 'border-border'}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium text-sm">{remark.createdBy.name}</span>
                    {index === 0 && (
                      <Badge variant="outline" className="text-xs">Latest</Badge>
                    )}
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-muted-foreground">
                      {formatDate(remark.createdAt)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {getTimeAgo(remark.createdAt)}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <p className="text-sm leading-relaxed flex-1">{remark.content}</p>
                  {remark.remarkType && (
                    <RemarkTypeBadge type={remark.remarkType} />
                  )}
                </div>
              </div>
            ))}
            
            {allRemarks.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No remarks found for this {entityType}</p>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
