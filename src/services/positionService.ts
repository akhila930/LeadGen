import { supabase } from '@/lib/supabase/config';
import { Position, PositionLevel } from '@/types';

export class PositionService {
  /**
   * Get all positions (active and inactive for admins, only active for others)
   */
  static async getPositions(includeInactive: boolean = false): Promise<Position[]> {
    try {
      let query = supabase
        .from('positions')
        .select('*')
        .order('department', { ascending: true })
        .order('level', { ascending: true })
        .order('name', { ascending: true });

      if (!includeInactive) {
        query = query.eq('is_active', true);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error fetching positions:', error);
        throw new Error(`Failed to fetch positions: ${error.message}`);
      }

      return (data || []).map(this.mapDatabaseToPosition);
    } catch (error) {
      console.error('PositionService.getPositions error:', error);
      throw error;
    }
  }

  /**
   * Get a single position by ID
   */
  static async getPositionById(id: string): Promise<Position | null> {
    try {
      const { data, error } = await supabase
        .from('positions')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Position not found
        }
        console.error('Error fetching position:', error);
        throw new Error(`Failed to fetch position: ${error.message}`);
      }

      return this.mapDatabaseToPosition(data);
    } catch (error) {
      console.error('PositionService.getPositionById error:', error);
      throw error;
    }
  }

  /**
   * Create a new position
   */
  static async createPosition(positionData: Omit<Position, 'id' | 'createdAt' | 'updatedAt'>): Promise<Position> {
    try {
      const { data: userData } = await supabase.auth.getUser();
      
      if (!userData.user) {
        throw new Error('User not authenticated');
      }

      const insertData = {
        name: positionData.name,
        description: positionData.description || null,
        department: positionData.department || null,
        level: positionData.level || null,
        is_active: positionData.isActive,
        created_by: userData.user.id
      };

      const { data, error } = await supabase
        .from('positions')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('Error creating position:', error);
        if (error.code === '23505') {
          throw new Error('A position with this name already exists');
        }
        throw new Error(`Failed to create position: ${error.message}`);
      }

      return this.mapDatabaseToPosition(data);
    } catch (error) {
      console.error('PositionService.createPosition error:', error);
      throw error;
    }
  }

  /**
   * Update an existing position
   */
  static async updatePosition(id: string, updates: Partial<Omit<Position, 'id' | 'createdAt' | 'updatedAt' | 'createdBy'>>): Promise<Position> {
    try {
      const updateData: any = {};

      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.description !== undefined) updateData.description = updates.description || null;
      if (updates.department !== undefined) updateData.department = updates.department || null;
      if (updates.level !== undefined) updateData.level = updates.level || null;
      if (updates.isActive !== undefined) updateData.is_active = updates.isActive;

      const { data, error } = await supabase
        .from('positions')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating position:', error);
        if (error.code === '23505') {
          throw new Error('A position with this name already exists');
        }
        throw new Error(`Failed to update position: ${error.message}`);
      }

      return this.mapDatabaseToPosition(data);
    } catch (error) {
      console.error('PositionService.updatePosition error:', error);
      throw error;
    }
  }

  /**
   * Delete a position (soft delete by setting is_active to false)
   */
  static async deletePosition(id: string): Promise<void> {
    try {
      // Check if position is being used by any users
      const { data: usersWithPosition, error: checkError } = await supabase
        .from('users')
        .select('id, name')
        .eq('position', id)
        .limit(1);

      if (checkError) {
        console.error('Error checking position usage:', checkError);
        throw new Error('Failed to check if position is in use');
      }

      if (usersWithPosition && usersWithPosition.length > 0) {
        throw new Error('Cannot delete position as it is currently assigned to users');
      }

      // Soft delete by setting is_active to false
      const { error } = await supabase
        .from('positions')
        .update({ is_active: false })
        .eq('id', id);

      if (error) {
        console.error('Error deleting position:', error);
        throw new Error(`Failed to delete position: ${error.message}`);
      }
    } catch (error) {
      console.error('PositionService.deletePosition error:', error);
      throw error;
    }
  }

  /**
   * Get positions grouped by department
   */
  static async getPositionsByDepartment(includeInactive: boolean = false): Promise<Record<string, Position[]>> {
    try {
      const positions = await this.getPositions(includeInactive);
      
      const grouped = positions.reduce((acc, position) => {
        const department = position.department || 'Other';
        if (!acc[department]) {
          acc[department] = [];
        }
        acc[department].push(position);
        return acc;
      }, {} as Record<string, Position[]>);

      return grouped;
    } catch (error) {
      console.error('PositionService.getPositionsByDepartment error:', error);
      throw error;
    }
  }

  /**
   * Search positions by name or department
   */
  static async searchPositions(query: string, includeInactive: boolean = false): Promise<Position[]> {
    try {
      let supabaseQuery = supabase
        .from('positions')
        .select('*')
        .or(`name.ilike.%${query}%,department.ilike.%${query}%,description.ilike.%${query}%`)
        .order('name', { ascending: true });

      if (!includeInactive) {
        supabaseQuery = supabaseQuery.eq('is_active', true);
      }

      const { data, error } = await supabaseQuery;

      if (error) {
        console.error('Error searching positions:', error);
        throw new Error(`Failed to search positions: ${error.message}`);
      }

      return (data || []).map(this.mapDatabaseToPosition);
    } catch (error) {
      console.error('PositionService.searchPositions error:', error);
      throw error;
    }
  }

  /**
   * Map database row to Position interface
   */
  private static mapDatabaseToPosition(data: any): Position {
    return {
      id: data.id,
      name: data.name,
      description: data.description || undefined,
      department: data.department || undefined,
      level: data.level as PositionLevel || undefined,
      isActive: data.is_active,
      createdBy: data.created_by || undefined,
      createdAt: new Date(data.created_at),
      updatedAt: new Date(data.updated_at)
    };
  }

  /**
   * Get available departments
   */
  static async getDepartments(): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('positions')
        .select('department')
        .eq('is_active', true)
        .not('department', 'is', null);

      if (error) {
        console.error('Error fetching departments:', error);
        throw new Error(`Failed to fetch departments: ${error.message}`);
      }

      const departments = [...new Set((data || []).map(item => item.department))];
      return departments.sort();
    } catch (error) {
      console.error('PositionService.getDepartments error:', error);
      throw error;
    }
  }
}
