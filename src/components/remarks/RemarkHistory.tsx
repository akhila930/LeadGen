
import { useState, useEffect } from "react";
import { useCRM } from "@/context/hooks";
import { format, isValid } from "date-fns";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Calendar, User, X } from "lucide-react";
import { HistoryEntry } from "@/types";
import { RemarkTypeBadge } from "./RemarkTypeBadge";

interface RemarkHistoryProps {
  isOpen: boolean;
  onClose: () => void;
  entityId?: string | number;
  entityType?: 'lead' | 'customer';
  entityName?: string;
}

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
}

export function RemarkHistory({ isOpen, onClose, entityId, entityType, entityName }: RemarkHistoryProps) {
  const {
    remarksRefreshTrigger,
    leads,
    customers,
    users,
    getAllCommunicationHistory,
  } = useCRM();
  const [remarks, setRemarks] = useState<Remark[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      fetchRemarks();
    }
  }, [isOpen, remarksRefreshTrigger]);

  const getEntityName = (entityType: string, entityId: string) => {
    if (entityType === 'lead') {
      const lead = leads.find(l => l.id === entityId);
      return lead?.name || 'Unknown Lead';
    } else if (entityType === 'customer') {
      const customer = customers.find(c => c.id === entityId);
      return customer?.name || 'Unknown Customer';
    }
    return 'Unknown Entity';
  };

  const getCreatorName = (creatorId: string) => {
    const creator = users.find(u => u.id === creatorId);
    return creator?.name || 'Unknown User';
  };

  const fetchRemarks = async () => {
    try {
      console.log("RemarkHistory: Starting to fetch remarks...");
      setLoading(true);
      setError(null);

      // Get all communication history and filter for remarks
      const allHistory = await getAllCommunicationHistory();
      console.log("RemarkHistory: Raw communication history:", JSON.stringify(allHistory, null, 2));

      // Filter for remarks only
      let remarkHistory = allHistory.filter((entry: any) =>
        entry.type === 'remark' || entry.remarkText || entry.remark_text ||
        (entry.notes && entry.type === 'remark')
      );

      // If entityId and entityType are provided, filter for that specific entity
      if (entityId && entityType) {
        remarkHistory = remarkHistory.filter((entry: any) => {
          const entryEntityId = entry.leadId || entry.lead_id || entry.customerId || entry.customer_id;
          const entryEntityType = entry.leadId || entry.lead_id ? 'lead' : 'customer';
          return String(entryEntityId) === String(entityId) && entryEntityType === entityType;
        });
      }

      console.log("RemarkHistory: Filtered remark history:", JSON.stringify(remarkHistory, null, 2));

      // Transform the data
      const transformedData = remarkHistory.map((remark: any) => {
        const remarkEntityType = remark.leadId || remark.lead_id ? 'lead' :
                          remark.customerId || remark.customer_id ? 'customer' : 'unknown';
        const remarkEntityId = remark.leadId || remark.lead_id || remark.customerId || remark.customer_id || '';

        // Get the content from either notes or remarkText or remark_text
        const content = remark.remarkText || remark.remark_text || remark.notes || '';

        // Get the creator ID and name
        let creatorId = '';
        let creatorName = 'Unknown User';

        if (remark.createdBy) {
          creatorId = typeof remark.createdBy === 'string' ? remark.createdBy : remark.createdBy.id;
          creatorName = typeof remark.createdBy === 'string' ? getCreatorName(remark.createdBy) : remark.createdBy.name;
        } else if (remark.created_by) {
          creatorId = remark.created_by;
          creatorName = getCreatorName(remark.created_by);
        } else if (remark.created_user) {
          creatorId = remark.created_user.id;
          creatorName = remark.created_user.name;
        }

        // Get entity name
        let remarkEntityName = entityName || 'Unknown Entity';
        if (!entityName) {
          if (remarkEntityType === 'lead') {
            if (remark.lead && remark.lead.name) {
              remarkEntityName = remark.lead.name;
            } else {
              remarkEntityName = getEntityName(remarkEntityType, String(remarkEntityId));
            }
          } else if (remarkEntityType === 'customer') {
            if (remark.customer && remark.customer.name) {
              remarkEntityName = remark.customer.name;
            } else {
              remarkEntityName = getEntityName(remarkEntityType, String(remarkEntityId));
            }
          }
        }

        return {
          id: remark.id,
          content,
          entityType: remarkEntityType as "lead" | "customer",
          entityId: String(remarkEntityId),
          entityName: remarkEntityName,
          createdAt: remark.date || remark.created_at || new Date().toISOString(),
          createdBy: {
            id: creatorId,
            name: creatorName
          },
          remarkType: remark.remark_type || remark.remarkType
        };
      });

      console.log("RemarkHistory: Transformed remarks data:", JSON.stringify(transformedData, null, 2));
      setRemarks(transformedData);
    } catch (err) {
      console.error("RemarkHistory: Error fetching remarks:", err);
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) {
      console.warn("No date string provided");
      return "No date";
    }
    
    try {
      const date = new Date(dateString);
      if (!isValid(date)) {
        console.warn("Invalid date received:", dateString);
        return "Invalid date";
      }
      return format(date, "PPp");
    } catch (error) {
      console.error("Error formatting date:", error);
      return "Invalid date";
    }
  };

  // Sort remarks by creation date (newest first)
  const sortedRemarks = remarks.sort((a, b) => {
    const dateA = new Date(a.createdAt);
    const dateB = new Date(b.createdAt);
    return dateB.getTime() - dateA.getTime();
  });

  const dialogTitle = entityName 
    ? `Remark History - ${entityName}` 
    : "All Remarks History";

  const dialogDescription = entityName
    ? `View all previous remarks for ${entityName}`
    : "View all remarks across leads and customers";

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            {dialogTitle}
          </DialogTitle>
          <DialogDescription>
            {dialogDescription}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {loading && (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4 animate-pulse" />
                <p className="text-muted-foreground">Loading remarks...</p>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-center py-8">
              <div className="text-center">
                <MessageSquare className="h-12 w-12 text-destructive mx-auto mb-4" />
                <p className="text-destructive font-medium">Error loading remarks</p>
                <p className="text-muted-foreground text-sm">{error}</p>
                <Button onClick={fetchRemarks} className="mt-4">
                  Try Again
                </Button>
              </div>
            </div>
          )}

          {!loading && !error && (
            <>
              {sortedRemarks.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No remarks found</h3>
                  <p className="text-muted-foreground text-center max-w-md">
                    {entityName 
                      ? `No remarks have been added for ${entityName} yet.`
                      : "No remarks have been added yet. Start by adding remarks to your leads and customers."}
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-[500px]">
                  <div className="space-y-4 pr-4">
                    {/* Summary Card */}
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-medium flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          Summary
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Total remarks:</span>
                          <Badge variant="secondary">{sortedRemarks.length}</Badge>
                        </div>
                        {entityName && (
                          <div className="flex items-center justify-between text-sm mt-2">
                            <span className="text-muted-foreground">Entity:</span>
                            <Badge variant={entityType === "lead" ? "secondary" : "default"}>
                              {entityType} - {entityName}
                            </Badge>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Remarks List */}
                    <div className="space-y-3">
                      {sortedRemarks.map((remark) => (
                        <Card key={remark.id} className="hover:bg-muted/50 transition-colors">
                          <CardContent className="p-4">
                            <div className="flex items-start justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                                  <User className="h-4 w-4 text-primary" />
                                </div>
                                <div>
                                  <p className="font-medium text-sm">{remark.createdBy.name}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {formatDate(remark.createdAt)}
                                  </p>
                                </div>
                              </div>
                              {!entityName && (
                                <Badge variant={remark.entityType === "lead" ? "secondary" : "default"} className="text-xs">
                                  {remark.entityType}: {remark.entityName}
                                </Badge>
                              )}
                            </div>
                            <div className="pl-11">
                              <div className="flex items-start gap-2">
                                <p className="text-sm leading-relaxed whitespace-pre-wrap flex-1">
                                  {remark.content}
                                </p>
                                {remark.remarkType && (
                                  <RemarkTypeBadge type={remark.remarkType} />
                                )}
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                </ScrollArea>
              )}
            </>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            <X className="h-4 w-4 mr-2" />
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
