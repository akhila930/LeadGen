
import { useEffect, useState } from 'react';
import { z } from 'zod';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useCRM } from '@/context/hooks';
import { useToast } from '@/hooks/use-toast';

interface FollowUpFormProps {
  isOpen: boolean;
  onClose: () => void;
  leadId?: string | number;
  customerId?: string | number;
  entityName: string;
}

const formSchema = z.object({
  notes: z.string().min(5, 'Notes must be at least 5 characters'),
  nextCallDate: z.date({
    required_error: 'Please select the next follow-up date',
  }),
});

export function FollowUpForm({ isOpen, onClose, leadId, customerId, entityName }: FollowUpFormProps) {
  const { addFollowUp, currentUser } = useCRM();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      notes: '',
      nextCallDate: new Date(),
    },
  });

  // --- Draft persistence (sessionStorage) ---
  useEffect(() => {
    const id = leadId ? `lead:${leadId}` : `customer:${customerId}`;
    const draftKey = `followUpFormDraft:${id}`;

    // Restore draft on mount
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw) {
        const draft = JSON.parse(raw) as { notes?: string; nextCallDate?: string };
        const values = {
          notes: draft.notes || '',
          nextCallDate: draft.nextCallDate ? new Date(draft.nextCallDate) : new Date(),
        };
        form.reset(values);
        toast({ description: 'Draft restored.' });
      }
    } catch {}

    // Persist on change
    const subscription = form.watch((value) => {
      try {
        const minimal = {
          notes: value.notes || '',
          nextCallDate: value.nextCallDate ? value.nextCallDate.toISOString?.() ?? value.nextCallDate : undefined,
        };
        sessionStorage.setItem(draftKey, JSON.stringify(minimal));
      } catch {}
    });

    return () => subscription.unsubscribe();
  }, [leadId, customerId, form, toast]);

  const onSubmit = async (values: z.infer<typeof formSchema>) => {
    if (!currentUser) return;

    setIsSubmitting(true);

    try {
      console.log('FollowUpForm: Submitting follow-up with values:', values);
      console.log('FollowUpForm: leadId:', leadId, 'customerId:', customerId);

      // Determine entity type and ID
      const entityType = leadId ? 'lead' : 'customer';
      const entityId = leadId ? String(leadId) : String(customerId);

      // Prepare follow-up data
      const followUpData = {
        notes: values.notes,
        nextCallDate: values.nextCallDate.toISOString(), // Convert Date to ISO string
        createdBy: currentUser.id,
      };

      console.log('FollowUpForm: Calling addFollowUp with:', { entityType, entityId, followUpData });

      // Call addFollowUp with correct parameters and await result
      await addFollowUp(entityType, entityId, followUpData);

      console.log('FollowUpForm: Follow-up added successfully');

      toast({
        title: "Follow-up added",
        description: `Follow-up for ${entityName} has been scheduled.`,
      });

      form.reset();
      // Clear draft on success
      try {
        const id = leadId ? `lead:${leadId}` : `customer:${customerId}`;
        sessionStorage.removeItem(`followUpFormDraft:${id}`);
      } catch {}
      onClose();
    } catch (error) {
      console.error('FollowUpForm: Error adding follow-up:', error);
      toast({
        title: "Error",
        description: "Failed to add follow-up. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Follow-up</DialogTitle>
          <DialogDescription>
            Log a follow-up for {entityName}
          </DialogDescription>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 py-4">
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Follow-up Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter notes about the conversation, outcomes, etc."
                      className="resize-none"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <FormField
              control={form.control}
              name="nextCallDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Next Follow-up Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant="outline"
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, 'PPP')
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) => date < new Date()}
                        initialFocus
                        className="pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <DialogFooter>
              <Button 
                type="button" 
                variant="outline" 
            onClick={() => { try { const id = leadId ? `lead:${leadId}` : `customer:${customerId}`; sessionStorage.removeItem(`followUpFormDraft:${id}`); } catch {}; onClose(); }}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button 
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Saving...' : 'Save Follow-up'}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
