import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { useCRM } from '@/context/hooks';
import { Position } from '@/types';
import { PositionService } from '@/services/positionService';
import { AddPositionDialog } from '@/components/positions/AddPositionDialog';
import { EditPositionDialog } from '@/components/positions/EditPositionDialog';
import { PositionsList } from '@/components/positions/PositionsList';
import { Layout } from '@/components/layout/Layout';
import { Plus, Search, Users, Building, Filter } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

export default function PositionsPage() {
  const { currentUser } = useCRM();
  const { toast } = useToast();
  
  const [positions, setPositions] = useState<Position[]>([]);
  const [filteredPositions, setFilteredPositions] = useState<Position[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('all');
  const [selectedLevel, setSelectedLevel] = useState<string>('all');
  const [showInactive, setShowInactive] = useState(false);
  
  // Dialog states
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedPosition, setSelectedPosition] = useState<Position | null>(null);

  // Check if user has permission to manage positions
  const canManagePositions = currentUser?.role === 'admin' || currentUser?.role === 'developer';

  useEffect(() => {
    loadPositions();
    loadDepartments();
  }, [showInactive]);

  useEffect(() => {
    filterPositions();
  }, [positions, searchQuery, selectedDepartment, selectedLevel]);

  const loadPositions = async () => {
    try {
      setLoading(true);
      const data = await PositionService.getPositions(showInactive);
      setPositions(data);
    } catch (error) {
      console.error('Error loading positions:', error);
      toast({
        title: 'Error',
        description: 'Failed to load positions. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const loadDepartments = async () => {
    try {
      const data = await PositionService.getDepartments();
      setDepartments(data);
    } catch (error) {
      console.error('Error loading departments:', error);
    }
  };

  const filterPositions = () => {
    let filtered = positions;

    // Filter by search query
    if (searchQuery) {
      filtered = filtered.filter(position =>
        position.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        position.department?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        position.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Filter by department
    if (selectedDepartment !== 'all') {
      filtered = filtered.filter(position => position.department === selectedDepartment);
    }

    // Filter by level
    if (selectedLevel !== 'all') {
      filtered = filtered.filter(position => position.level === selectedLevel);
    }

    setFilteredPositions(filtered);
  };

  const handlePositionCreated = (newPosition: Position) => {
    setPositions(prev => [...prev, newPosition]);
    setIsAddDialogOpen(false);
    toast({
      title: 'Success',
      description: 'Position created successfully.',
    });
  };

  const handlePositionUpdated = (updatedPosition: Position) => {
    setPositions(prev => prev.map(p => p.id === updatedPosition.id ? updatedPosition : p));
    setIsEditDialogOpen(false);
    setSelectedPosition(null);
    toast({
      title: 'Success',
      description: 'Position updated successfully.',
    });
  };

  const handlePositionDeleted = (deletedPositionId: string) => {
    setPositions(prev => prev.map(p => 
      p.id === deletedPositionId ? { ...p, isActive: false } : p
    ));
    toast({
      title: 'Success',
      description: 'Position deleted successfully.',
    });
  };

  const handleEditPosition = (position: Position) => {
    setSelectedPosition(position);
    setIsEditDialogOpen(true);
  };

  const activePositionsCount = positions.filter(p => p.isActive).length;
  const departmentsCount = new Set(positions.filter(p => p.isActive).map(p => p.department)).size;

  if (!canManagePositions) {
    return (
      <Layout>
        <div className="container mx-auto p-6">
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <h2 className="text-xl font-semibold mb-2">Access Denied</h2>
                <p className="text-muted-foreground">
                  You don't have permission to manage positions. Only admins and developers can access this page.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Position Management</h1>
          <p className="text-muted-foreground">
            Create and manage job positions for your organization
          </p>
        </div>
        <Button onClick={() => setIsAddDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Position
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Positions</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activePositionsCount}</div>
            <p className="text-xs text-muted-foreground">
              Active positions
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Departments</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{departmentsCount}</div>
            <p className="text-xs text-muted-foreground">
              Different departments
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Filtered Results</CardTitle>
            <Filter className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{filteredPositions.length}</div>
            <p className="text-xs text-muted-foreground">
              Matching filters
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Filters</CardTitle>
          <CardDescription>Filter positions by various criteria</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search positions..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
              <SelectTrigger>
                <SelectValue placeholder="All Departments" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {departments.map(dept => (
                  <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            <Select value={selectedLevel} onValueChange={setSelectedLevel}>
              <SelectTrigger>
                <SelectValue placeholder="All Levels" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="junior">Junior</SelectItem>
                <SelectItem value="senior">Senior</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="executive">Executive</SelectItem>
              </SelectContent>
            </Select>
            
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="showInactive"
                checked={showInactive}
                onChange={(e) => setShowInactive(e.target.checked)}
                className="rounded"
              />
              <label htmlFor="showInactive" className="text-sm">
                Show inactive
              </label>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Positions List */}
      <PositionsList
        positions={filteredPositions}
        loading={loading}
        onEdit={handleEditPosition}
        onDelete={handlePositionDeleted}
        canManage={canManagePositions}
      />

      {/* Dialogs */}
      <AddPositionDialog
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onPositionCreated={handlePositionCreated}
      />

      {selectedPosition && (
        <EditPositionDialog
          isOpen={isEditDialogOpen}
          onClose={() => {
            setIsEditDialogOpen(false);
            setSelectedPosition(null);
          }}
          position={selectedPosition}
          onPositionUpdated={handlePositionUpdated}
        />
      )}
      </div>
    </Layout>
  );
}
