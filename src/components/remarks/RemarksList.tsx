
import { useState, useEffect, useMemo } from "react";
import { useCRM } from "@/context/hooks";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Search, Filter, MessageSquare, Users, Calendar, RefreshCw, Download } from "lucide-react";
import { EntityRemarkSummary } from "./EntityRemarkSummary";
import { ExportService } from '@/services/exportService';
import { format, isValid } from "date-fns";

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

interface EntityRemarkGroup {
  entityType: 'lead' | 'customer';
  entityId: string;
  entityName: string;
  latestRemark: Remark;
  totalRemarks: number;
  allRemarks: Remark[];
}

export function RemarksList() {
  const {
    currentUser,
    remarksRefreshTrigger,
    leads,
    customers,
    users,
    getAllCommunicationHistory,
    developerAdminFilterId,
    developerEmployeeFilterId,
    adminEmployeeFilterId,
    setDeveloperAdminFilter,
    setAdminEmployeeFilter,
    hasServiceTypeAccess
  } = useCRM();
  const [remarks, setRemarks] = useState<Remark[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "lead" | "customer">("all");
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    console.log("RemarksList: remarksRefreshTrigger changed, fetching remarks...");
    fetchRemarks();
  }, [remarksRefreshTrigger]);

  // Refresh when developer admin filter changes
  useEffect(() => {
    if (currentUser?.role === 'developer') {
      console.log("RemarksList: Developer admin filter changed, re-filtering remarks...");
      // No need to fetch again, just trigger re-render by updating state
      // The filtering logic will handle the admin filter
    }
  }, [developerAdminFilterId, developerEmployeeFilterId, currentUser?.role]);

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

  const handleDownloadRemarks = () => {
    // Get all individual remarks from the filtered entity groups
    const filteredIndividualRemarks: any[] = [];

    entityRemarkGroups.forEach(group => {
      group.allRemarks.forEach(remark => {
        filteredIndividualRemarks.push({
          id: remark.id,
          type: remark.entityType,
          leadId: remark.entityType === 'lead' ? remark.entityId : undefined,
          customerId: remark.entityType === 'customer' ? remark.entityId : undefined,
          content: remark.content,
          createdBy: remark.createdBy.name,
          createdAt: remark.createdAt,
          updatedAt: remark.createdAt // Using createdAt as updatedAt since we don't have separate updatedAt
        });
      });
    });

    // Export the filtered remarks directly (no need for additional filtering since they're already filtered)
    ExportService.exportRemarks(filteredIndividualRemarks, `remarks_export_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const getCreatorName = (creatorId: string) => {
    const creator = users.find(u => u.id === creatorId);
    return creator?.name || 'Unknown User';
  };

  const fetchRemarks = async () => {
    try {
      console.log("RemarksList: Starting to fetch remarks...");
      setLoading(true);
      setError(null);

      // Get all communication history and filter for remarks
      const allHistory = await getAllCommunicationHistory();
      console.log("RemarksList: Raw communication history:", JSON.stringify(allHistory, null, 2));

      // Debug: Check for qwerty's remarks specifically
      const qwertyRemarks = allHistory.filter((entry: any) =>
        entry.createdBy === 'ccfc1a4e-c27d-49c7-afa6-f4de8e5abab6' ||
        entry.created_by === 'ccfc1a4e-c27d-49c7-afa6-f4de8e5abab6' ||
        entry.made_by === 'ccfc1a4e-c27d-49c7-afa6-f4de8e5abab6'
      );
      console.log("🎯 QWERTY REMARKS IN RAW DATA:", qwertyRemarks.length, qwertyRemarks);

      // Filter for remarks only - handle both formats
      const remarkHistory = allHistory.filter((entry: any) =>
        entry.type === 'remark' || entry.remarkText || entry.remark_text ||
        (entry.notes && entry.type === 'remark')
      );

      console.log("RemarksList: Filtered remark history:", JSON.stringify(remarkHistory, null, 2));

      // Transform the data to ensure all required fields are present
      const transformedData = remarkHistory.map((remark: any) => {
        // Handle both HistoryEntry format and Supabase communication_records format
        const entityType = remark.leadId || remark.lead_id ? 'lead' :
                          remark.customerId || remark.customer_id ? 'customer' : 'unknown';
        const entityId = remark.leadId || remark.lead_id || remark.customerId || remark.customer_id || '';

        // Get the content from either notes or remarkText or remark_text
        const content = remark.remarkText || remark.remark_text || remark.notes || '';

        // Get the creator ID - handle different formats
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

        // Get entity name - handle both formats
        let entityName = 'Unknown Entity';
        if (entityType === 'lead') {
          if (remark.lead && remark.lead.name) {
            entityName = remark.lead.name;
          } else {
            entityName = getEntityName(entityType, String(entityId));
          }
        } else if (entityType === 'customer') {
          if (remark.customer && remark.customer.name) {
            entityName = remark.customer.name;
          } else {
            entityName = getEntityName(entityType, String(entityId));
          }
        }

        return {
          id: remark.id,
          content,
          entityType: entityType as "lead" | "customer",
          entityId: String(entityId),
          entityName,
          createdAt: remark.date || remark.created_at || new Date().toISOString(),
          createdBy: {
            id: creatorId,
            name: creatorName
          },
          // carry remark type if available
          remarkType: remark.remark_type || remark.remarkType
        };
      });

      console.log("RemarksList: Transformed remarks data:", JSON.stringify(transformedData, null, 2));

      // Debug: Check if qwerty's customers exist
      const qwertyCustomerIds = ['40b697d0-6d16-49ba-8e69-52db9c02618d', '87ab3ad2-9bfb-465f-a715-b80e7f508056'];
      qwertyCustomerIds.forEach(customerId => {
        const customer = customers.find(c => c.id === customerId);
        console.log(`🔍 Customer ${customerId} exists in frontend:`, !!customer, customer?.name || 'NOT FOUND');
      });

      setRemarks(transformedData);
    } catch (err) {
      console.error("RemarksList: Error fetching remarks:", err);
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

  // Helper function to get entity for a remark
  const getEntityForRemark = (remark: Remark) => {
    if (remark.entityType === 'lead') {
      return leads.find(l => l.id === remark.entityId);
    } else if (remark.entityType === 'customer') {
      return customers.find(c => c.id === remark.entityId);
    }
    return null;
  };

  // Group remarks by entity and get latest for each
  const entityRemarkGroups = useMemo(() => {
    console.log("RemarksList: Computing entity remark groups");

    // Apply role-based filtering first
    let filteredRemarks = remarks;

    if (currentUser?.role === 'developer' && developerAdminFilterId) {
      console.log("=== DEVELOPER FILTER DEBUG START ===");
      console.log("RemarksList: Applying developer admin filter:", developerAdminFilterId);
      console.log("RemarksList: Developer employee filter:", developerEmployeeFilterId);
      console.log("RemarksList: Total remarks before filtering:", remarks.length);

      // Debug all users with detailed info
      console.log("RemarksList: All users with hierarchy:");
      users.forEach(user => {
        console.log(`  User: ${user.name} (${user.id}) - Role: ${user.role} - CreatedByAdminId: ${user.createdByAdminId}`);
      });

      // Debug all entities with ownership
      console.log("RemarksList: All leads with ownership:");
      leads.forEach(lead => {
        console.log(`  Lead: ${lead.name} (${lead.id}) - CreatedBy: ${lead.createdBy} - AssignedTo: ${lead.assignedTo}`);
      });

      console.log("RemarksList: All customers with ownership:");
      customers.forEach(customer => {
        console.log(`  Customer: ${customer.name} (${customer.id}) - CreatedBy: ${customer.createdBy} - AssignedTo: ${customer.assignedTo}`);
      });

      // Find subordinates using multiple approaches
      console.log(`RemarksList: Looking for subordinates of admin: ${developerAdminFilterId}`);

      // Find subordinates using multiple approaches
      console.log(`RemarksList: Looking for subordinates of admin: ${developerAdminFilterId}`);
      console.log(`RemarksList: Total users available: ${users.length}`);

      // Debug: Log all users first
      users.forEach(user => {
        console.log(`  User: ${user.name} (${user.id}) - Role: ${user.role} - CreatedByAdminId: ${user.createdByAdminId || 'null'}`);
      });

      // Approach 1: Standard hierarchy via createdByAdminId
      const subordinateIds1 = users
        .filter(user => {
          const isEmployeeRole = user.role === 'employee' || user.role === 'relationship_manager' ||
                               user.role === 'operations_executive' || user.role === 'accountant' ||
                               user.role === 'senior_sales_manager' || user.role === 'junior_sales_manager' ||
                               user.role === 'manager' || user.role === 'executive';

          const isSubordinate = isEmployeeRole && user.createdByAdminId === developerAdminFilterId;

          console.log(`  Checking user: ${user.name} (${user.id}) - Role: ${user.role} - CreatedByAdminId: ${user.createdByAdminId} - IsEmployeeRole: ${isEmployeeRole} - IsSubordinate: ${isSubordinate}`);

          if (isSubordinate) {
            console.log(`  ✅ Found subordinate via createdByAdminId: ${user.name} (${user.id})`);
          }
          return isSubordinate;
        })
        .map(user => user.id);

      // Approach 2: All employee-type users (fallback)
      const allEmployeeIds = users
        .filter(user => {
          const isEmployeeRole = user.role === 'employee' || user.role === 'relationship_manager' ||
                               user.role === 'operations_executive' || user.role === 'accountant' ||
                               user.role === 'senior_sales_manager' || user.role === 'junior_sales_manager' ||
                               user.role === 'manager' || user.role === 'executive';

          if (isEmployeeRole) {
            console.log(`  📋 All employee: ${user.name} (${user.id}) - Role: ${user.role}`);
          }
          return isEmployeeRole;
        })
        .map(user => user.id);

      console.log(`RemarksList: Subordinates via createdByAdminId: [${subordinateIds1.join(', ')}]`);
      console.log(`RemarksList: All employee-type users: [${allEmployeeIds.join(', ')}]`);

      // Use subordinates if found, otherwise use all employees as fallback
      const subordinateIds = subordinateIds1.length > 0 ? subordinateIds1 : allEmployeeIds;
      console.log(`RemarksList: Final subordinate IDs to use: [${subordinateIds.join(', ')}]`);

      // Debug: Check if qwerty is included
      const qwertyId = 'ccfc1a4e-c27d-49c7-afa6-f4de8e5abab6';
      console.log(`🔍 DEBUG: Is qwerty (${qwertyId}) in subordinateIds? ${subordinateIds.includes(qwertyId)}`);
      console.log(`🔍 DEBUG: Is qwerty in subordinateIds1? ${subordinateIds1.includes(qwertyId)}`);
      console.log(`🔍 DEBUG: Is qwerty in allEmployeeIds? ${allEmployeeIds.includes(qwertyId)}`);

      // Create final relevant user IDs array
      const finalRelevantUserIds = [developerAdminFilterId, ...subordinateIds];
      console.log(`🔍 DEBUG: Final relevant user IDs: [${finalRelevantUserIds.join(', ')}]`);
      console.log(`🔍 DEBUG: Is qwerty in final relevant user IDs? ${finalRelevantUserIds.includes(qwertyId)}`);

      filteredRemarks = remarks.filter((remark) => {
        const entity = getEntityForRemark(remark);
        if (!entity) {
          console.log(`❌ No entity found for remark ${remark.id} (entityType: ${remark.entityType}, entityId: ${remark.entityId})`);
          return false;
        }

        console.log(`\n🔍 Processing remark ${remark.id} for entity "${entity.name}" (${remark.entityType}:${remark.entityId})`);
        console.log(`   Entity CreatedBy: ${entity.createdBy}`);
        console.log(`   Entity AssignedTo: ${entity.assignedTo}`);

        if (developerEmployeeFilterId) {
          // Specific employee selected - show only that employee's remarks
          const entityCreatedByMatch = entity.createdBy === developerEmployeeFilterId;
          const entityAssignedToMatch = entity.assignedTo === developerEmployeeFilterId;
          const remarkCreatedByMatch = remark.createdBy.id === developerEmployeeFilterId;
          const belongsToEmployee = entityCreatedByMatch || entityAssignedToMatch || remarkCreatedByMatch;

          console.log(`👤 Employee filter active: ${developerEmployeeFilterId}`);
          console.log(`   Entity CreatedBy: ${entity.createdBy} - Match: ${entityCreatedByMatch}`);
          console.log(`   Entity AssignedTo: ${entity.assignedTo} - Match: ${entityAssignedToMatch}`);
          console.log(`   Remark CreatedBy: ${remark.createdBy.id} - Match: ${remarkCreatedByMatch}`);
          console.log(`   ✅ Result: ${belongsToEmployee ? 'INCLUDED' : 'EXCLUDED'}`);
          return belongsToEmployee;
        } else {
          // Only admin selected - show admin + all subordinates
          const relevantUserIds = [developerAdminFilterId, ...subordinateIds];

          // Check both entity ownership AND remark creation
          const entityCreatedByMatch = relevantUserIds.includes(entity.createdBy);
          const entityAssignedToMatch = relevantUserIds.includes(entity.assignedTo);
          const remarkCreatedByMatch = relevantUserIds.includes(remark.createdBy.id);

          const belongsToAdminOrSubordinates = entityCreatedByMatch || entityAssignedToMatch || remarkCreatedByMatch;

          console.log(`🏢 Admin filter active: ${developerAdminFilterId}`);
          console.log(`   Relevant user IDs: [${relevantUserIds.join(', ')}]`);
          console.log(`   Entity CreatedBy (${entity.createdBy}) in relevant users: ${entityCreatedByMatch}`);
          console.log(`   Entity AssignedTo (${entity.assignedTo}) in relevant users: ${entityAssignedToMatch}`);
          console.log(`   Remark CreatedBy (${remark.createdBy.id}) in relevant users: ${remarkCreatedByMatch}`);

          // Special debug for qwerty's remarks
          if (remark.createdBy.id === 'ccfc1a4e-c27d-49c7-afa6-f4de8e5abab6') {
            console.log(`🎯 QWERTY REMARK FOUND!`);
            console.log(`   Entity: ${entity.name || 'Unknown'} (${entity.id})`);
            console.log(`   Entity CreatedBy: ${entity.createdBy}`);
            console.log(`   Entity AssignedTo: ${entity.assignedTo}`);
            console.log(`   Remark CreatedBy: ${remark.createdBy.id}`);
            console.log(`   Should be included: ${belongsToAdminOrSubordinates}`);
          }

          console.log(`   ✅ Result: ${belongsToAdminOrSubordinates ? 'INCLUDED' : 'EXCLUDED'}`);

          return belongsToAdminOrSubordinates;
        }
      });

      console.log(`\n📊 Filtering complete: ${remarks.length} → ${filteredRemarks.length} remarks`);
      console.log("=== DEVELOPER FILTER DEBUG END ===\n");

      console.log(`RemarksList: Filtered ${remarks.length} remarks to ${filteredRemarks.length} for developer filter`);
    } else if (currentUser?.role === 'admin' && adminEmployeeFilterId) {
      filteredRemarks = remarks.filter((remark) => {
        const entity = getEntityForRemark(remark);
        return entity && (entity.createdBy === adminEmployeeFilterId || entity.assignedTo === adminEmployeeFilterId);
      });
    } else if (currentUser?.role === 'employee') {
      filteredRemarks = remarks.filter((remark) => {
        const entity = getEntityForRemark(remark);
        if (!entity) return false;

        const hasEntityAccess = entity.createdBy === currentUser.id || entity.assignedTo === currentUser.id;
        const hasServiceAccess = (entity.serviceTypes || []).some(type => hasServiceTypeAccess(type));

        return hasEntityAccess && hasServiceAccess;
      });
    }

    // Group by entity
    const groupedByEntity = new Map<string, Remark[]>();

    filteredRemarks.forEach(remark => {
      const entityKey = `${remark.entityType}-${remark.entityId}`;
      if (!groupedByEntity.has(entityKey)) {
        groupedByEntity.set(entityKey, []);
      }
      groupedByEntity.get(entityKey)!.push(remark);
    });

    // Create entity groups with latest remark
    const groups: EntityRemarkGroup[] = [];

    groupedByEntity.forEach((entityRemarks, entityKey) => {
      const sortedRemarks = entityRemarks.sort((a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );

      const latestRemark = sortedRemarks[0];

      groups.push({
        entityType: latestRemark.entityType,
        entityId: latestRemark.entityId,
        entityName: latestRemark.entityName,
        latestRemark: latestRemark,
        totalRemarks: sortedRemarks.length,
        allRemarks: sortedRemarks
      });
    });

    // Apply UI filters and sort
    const filtered = groups.filter((group) => {
      const matchesFilter = filter === "all" || group.entityType === filter;
      const matchesSearch = searchQuery === "" ||
        group.entityName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        group.latestRemark.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        group.latestRemark.createdBy.name.toLowerCase().includes(searchQuery.toLowerCase());

      return matchesFilter && matchesSearch;
    });

    return filtered.sort((a, b) =>
      new Date(b.latestRemark.createdAt).getTime() - new Date(a.latestRemark.createdAt).getTime()
    );
  }, [remarks, currentUser, developerAdminFilterId, developerEmployeeFilterId, adminEmployeeFilterId,
      users, hasServiceTypeAccess, filter, searchQuery, leads, customers]);

  // Calculate statistics
  const totalEntitiesWithRemarks = entityRemarkGroups.length;
  const totalRemarks = entityRemarkGroups.reduce((sum, group) => sum + group.totalRemarks, 0);
  const leadEntities = entityRemarkGroups.filter(g => g.entityType === 'lead').length;
  const customerEntities = entityRemarkGroups.filter(g => g.entityType === 'customer').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="text-center">
          <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Loading remarks...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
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
    );
  }

  return (
    <div className="space-y-6">
      {/* Filter Indicator */}
      {((currentUser?.role === 'developer' && (developerAdminFilterId || developerEmployeeFilterId)) ||
        (currentUser?.role === 'admin' && adminEmployeeFilterId)) && (
        <Card className="border-primary">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-primary" />
              <div className="text-sm text-foreground">
                {currentUser?.role === 'developer' && developerEmployeeFilterId ? (
                  <p>
                    Showing remarks for Employee: <strong>{users.find(u => u.id === developerEmployeeFilterId)?.name || 'Unknown Employee'}</strong>
                    {' '}under Admin: <strong>{users.find(u => u.id === developerAdminFilterId)?.name || 'Unknown Admin'}</strong>
                  </p>
                ) : currentUser?.role === 'developer' && developerAdminFilterId ? (
                  <p>
                    Showing remarks for Admin: <strong>{users.find(u => u.id === developerAdminFilterId)?.name || 'Unknown Admin'}</strong> and all employees
                  </p>
                ) : currentUser?.role === 'admin' && adminEmployeeFilterId ? (
                  <p>
                    Showing remarks for Employee: <strong>{users.find(u => u.id === adminEmployeeFilterId)?.name || 'Unknown Employee'}</strong>
                  </p>
                ) : null}
              </div>
              <Badge variant="outline" className="text-xs">
                {totalEntitiesWithRemarks} entities
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                if (currentUser?.role === 'developer') {
                  setDeveloperAdminFilter(null);
                } else if (currentUser?.role === 'admin') {
                  setAdminEmployeeFilter(null);
                }
              }}
            >
              Clear Filter
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Remarks</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalRemarks}</div>
            <p className="text-xs text-muted-foreground">
              Across {totalEntitiesWithRemarks} entities
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Leads with Remarks</CardTitle>
            <Users className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{leadEntities}</div>
            <p className="text-xs text-muted-foreground">
              Leads with communication history
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Customers with Remarks</CardTitle>
            <Calendar className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{customerEntities}</div>
            <p className="text-xs text-muted-foreground">
              Customers with communication history
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex flex-col sm:flex-row gap-4 flex-1">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by entity name, remark content, or creator..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8"
                  />
                </div>
              </div>
              <Select value={filter} onValueChange={(value: "all" | "lead" | "customer") => setFilter(value)}>
                <SelectTrigger className="w-full sm:w-[180px]">
                  <SelectValue placeholder="Filter by type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Entities</SelectItem>
                  <SelectItem value="lead">Leads Only</SelectItem>
                  <SelectItem value="customer">Customers Only</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex space-x-2">
              <Button
                variant="outline"
                onClick={fetchRemarks}
                className="flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
              <Button
                variant="outline"
                onClick={handleDownloadRemarks}
                className="flex items-center gap-2"
              >
                <Download className="h-4 w-4" />
                Download
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Entity Remarks Summary */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Latest Remarks by Entity</h3>
            <p className="text-sm text-muted-foreground">
              Showing the most recent remark for each lead and customer. Click "View History" to see all remarks.
            </p>
          </div>
        </div>

        {entityRemarkGroups.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No remarks found</h3>
              <p className="text-muted-foreground text-center max-w-md">
                {searchQuery || filter !== 'all'
                  ? "Try adjusting your search terms or filters to find what you're looking for."
                  : "No remarks have been added yet. Start by adding remarks to your leads and customers."}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {entityRemarkGroups.map((group) => (
              <EntityRemarkSummary
                key={`${group.entityType}-${group.entityId}`}
                entityType={group.entityType}
                entityId={group.entityId}
                entityName={group.entityName}
                latestRemark={group.latestRemark}
                totalRemarks={group.totalRemarks}
                allRemarks={group.allRemarks}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
