import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { useState, useEffect } from 'react';
import { api } from '@/services/api';

interface AdminStatsData {
  id: string;
  name: string;
  role: string;
  leadsCount: number;
  customersCount: number;
}

interface AdminStatsChartProps {
  title?: string;
}

export function AdminStatsChart({ title }: AdminStatsChartProps) {
  const [adminStats, setAdminStats] = useState<AdminStatsData[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAdminStats = async () => {
      setIsLoading(true);
      setError(null);

      try {
        console.log('Fetching admin stats');
        
        const data = await api.get<AdminStatsData[]>('/api/admin-stats');
        setAdminStats(data);
        console.log('Admin stats fetched:', data);
      } catch (err) {
        console.error('Error fetching admin stats:', err);
        setError(err instanceof Error ? err.message : 'Failed to load admin stats');
      } finally {
        setIsLoading(false);
      }
    };

    fetchAdminStats();
  }, []);

  // Transform data for the chart
  const chartData = adminStats.map(admin => ({
    name: admin.name,
    leads: admin.leadsCount,
    customers: admin.customersCount,
    total: admin.leadsCount + admin.customersCount
  })).sort((a, b) => b.total - a.total); // Sort by total descending

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title || 'Admin Performance'}</CardTitle>
        </CardHeader>
        <CardContent className="h-[400px] flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
            <p className="text-sm text-muted-foreground">Loading admin stats...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title || 'Admin Performance'}</CardTitle>
        </CardHeader>
        <CardContent className="h-[400px] flex items-center justify-center">
          <div className="text-center">
            <p className="text-sm text-red-600 mb-2">Error loading admin stats</p>
            <p className="text-xs text-muted-foreground">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (adminStats.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{title || 'Admin Performance'}</CardTitle>
        </CardHeader>
        <CardContent className="h-[400px] flex items-center justify-center">
          <div className="text-center">
            <p className="text-sm text-muted-foreground">No admins found</p>
            <p className="text-xs text-muted-foreground">No admin users in the system</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title || 'Admin Performance'}</CardTitle>
        <p className="text-sm text-muted-foreground">
          Leads and customers for each admin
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
              labelFormatter={(label) => `Admin: ${label}`}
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
