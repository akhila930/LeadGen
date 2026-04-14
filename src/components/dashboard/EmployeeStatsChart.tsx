import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useState, useEffect } from 'react';
import { api } from '@/services/api';
import { useCRM } from '@/context/hooks';

interface EmployeeStatsData {
  id: string;
  name: string;
  role: string;
  leadsCount: number;
  customersCount: number;
}

interface EmployeeStatsChartProps {
  selectedAdminId?: string | null;
  title?: string;
}

export function EmployeeStatsChart({ selectedAdminId, title }: EmployeeStatsChartProps) {
  const [employeeStats, setEmployeeStats] = useState<EmployeeStatsData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { currentUser } = useCRM();

  useEffect(() => {
    const fetchEmployeeStats = async () => {
      setIsLoading(true);
      setError(null);

      try {
        console.log('Fetching employee stats for admin:', selectedAdminId);
        
        // Determine which admin ID to use
        let adminId = selectedAdminId;
        
        // If current user is admin and no specific admin selected, use current user's ID
        if (currentUser?.role === 'admin' && !selectedAdminId) {
          adminId = currentUser.id;
        }

        const endpoint = adminId 
          ? `/api/employee-stats?adminId=${adminId}`
          : '/api/employee-stats';

        const data = await api.get<EmployeeStatsData[]>(endpoint);
        setEmployeeStats(data);
        console.log('Employee stats fetched:', data);
      } catch (err) {
        console.error('Error fetching employee stats:', err);
        setError(err instanceof Error ? err.message : 'Failed to load employee stats');
      } finally {
        setIsLoading(false);
      }
    };

    fetchEmployeeStats();
  }, [selectedAdminId, currentUser?.id, currentUser?.role]);

  // Transform data for the chart
  const chartData = employeeStats.map(employee => ({
    name: employee.name,
    leads: employee.leadsCount,
    customers: employee.customersCount,
    total: employee.leadsCount + employee.customersCount
  })).sort((a, b) => b.total - a.total); // Sort by total descending

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title || 'Employee Performance'}</CardTitle>
        </CardHeader>
        <CardContent className="h-[400px] flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Loading employee stats...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title || 'Employee Performance'}</CardTitle>
        </CardHeader>
        <CardContent className="h-[400px] flex items-center justify-center">
          <div className="text-center">
            <p className="text-sm text-red-600 mb-2">Error loading employee stats</p>
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (employeeStats.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title || 'Employee Performance'}</CardTitle>
        </CardHeader>
        <CardContent className="h-[400px] flex items-center justify-center">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">No employees found</p>
            <p className="text-xs text-muted-foreground">No employees under this admin</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title || 'Employee Performance'}</CardTitle>
        <p className="text-sm text-muted-foreground">
          Leads and customers assigned to each employee
        </p>
      </CardHeader>
      <CardContent className="h-[400px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            margin={{
              top: 20,
              right: 30,
              left: 20,
              bottom: 60,
            }}
          >
            <XAxis 
              dataKey="name" 
              angle={-45}
              textAnchor="end"
              height={80}
              interval={0}
            />
            <YAxis />
            <Tooltip 
              formatter={(value, name) => [value, name === 'leads' ? 'Leads' : 'Customers']}
              labelFormatter={(label) => `Employee: ${label}`}
            />
            <Legend />
            <Bar 
              dataKey="leads" 
              fill="#3b82f6" 
              name="Leads"
              radius={[2, 2, 0, 0]}
            />
            <Bar 
              dataKey="customers" 
              fill="#10b981" 
              name="Customers"
              radius={[2, 2, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
