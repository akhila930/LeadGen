import { Layout } from '@/components/layout/Layout';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { useCRM } from '@/context/hooks';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ServiceType } from '@/types';

const formSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  email: z.string().email({ message: "Invalid email address." }),
  password: z.string().min(8, { message: "Password must be at least 8 characters." }),
});

type FormValues = z.infer<typeof formSchema>;

export function AddDeveloperPage() {
  // Hooks must be called at the top level
  const { addUser, currentUser } = useCRM();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = React.useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  // Only developers can add other developers - Render check after hooks
  if (currentUser?.role !== 'developer') {
    // Maybe navigate away or show unauthorized message
    return <Layout><p>Unauthorized</p></Layout>; 
  }

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    try {
      // Create developer user data with full permissions
      const developerData = {
        ...values,
        role: 'developer' as const,
        position: 'System Developer',
        permissions: {
          leads: {
            view: 'all',
            create: true,
            edit: 'all',
            delete: 'all',
            assign: true,
            convert: true,
            import: true
          },
          customers: {
            view: 'all',
            create: true,
            edit: 'all',
            delete: 'all',
            assign: true,
            import: true
          },
          communications: {
            view: 'all',
            create: true,
            edit: 'all',
            delete: 'all'
          },
          followUps: {
            view: 'all',
            create: true,
            edit: 'all',
            delete: 'all'
          },
          users: {
            view: 'all',
            create: true,
            edit: 'all',
            delete: true
          },
          renewals: {
            view: 'all',
            manage: 'all'
          },
          viewUsers: true,
          createAdmin: true,
          createEmployee: true,
          editUserPermissions: true,
          deleteUser: true
        },
        serviceTypeAccess: ['training', 'wealth', 'equity', 'insurance', 'mutual_funds', 'PMS', 'AIF', 'others'] as ServiceType[],
        createdByAdminId: currentUser.id, // Set the current developer as creator
      };

      await addUser(developerData);
      
      toast({
        title: "Success",
        description: "Developer user created successfully!",
      });
      
      navigate('/users');
    } catch (error) {
      console.error('Error creating developer:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create developer user",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Layout>
      <div className="max-w-2xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Add New Developer</CardTitle>
            <CardDescription>
              Create a new developer user with full system permissions.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Full Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter developer's full name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="Enter email address" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input type="password" placeholder="Enter password (min 8 characters)" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
          </CardContent>
          <CardFooter className="flex justify-between">
            <Button 
              variant="outline" 
              onClick={() => navigate('/users')}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button 
              onClick={form.handleSubmit(onSubmit)}
              disabled={isLoading}
            >
              {isLoading ? "Creating..." : "Create Developer"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </Layout>
  );
}
