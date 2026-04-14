import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { FollowUp } from "@/types";
import { ExtendedFollowUp } from "@/types/followUp";
import { StepDatePicker } from "@/components/ui/step-date-picker";
import { Textarea } from "@/components/ui/textarea";

interface FollowUpRescheduleDialogProps {
  isOpen: boolean;
  onClose: () => void;
  followUp: ExtendedFollowUp;
  onReschedule: (followUp: FollowUp, newDate: Date, notes: string) => void;
}

const formSchema = z.object({
  nextCallDate: z.date({
    required_error: "Please select a date for the next follow-up",
  }),
  notes: z.string().min(1, "Notes are required"),
});

type FormValues = z.infer<typeof formSchema>;

export function FollowUpRescheduleDialog({ 
  isOpen, 
  onClose, 
  followUp, 
  onReschedule 
}: FollowUpRescheduleDialogProps) {
  const { toast } = useToast();
  
  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      nextCallDate: followUp ? new Date(followUp.nextCallDate) : new Date(),
      notes: followUp?.notes || "",
    },
  });
  
  React.useEffect(() => {
    if (isOpen && followUp) {
      form.reset({
        nextCallDate: new Date(followUp.nextCallDate),
        notes: followUp.notes || "",
      });
    }
  }, [isOpen, followUp, form]);
  
  const handleSubmit = (data: FormValues) => {
    console.log('FollowUpRescheduleDialog: Submitting reschedule with data:', data);
    console.log('FollowUpRescheduleDialog: Follow-up being rescheduled:', followUp);

    try {
      onReschedule(followUp, data.nextCallDate, data.notes);

      toast({
        title: "Follow-up rescheduled",
        description: `The follow-up has been rescheduled to ${format(data.nextCallDate, 'PPP')}`,
      });

      onClose();
    } catch (error) {
      console.error('FollowUpRescheduleDialog: Error in handleSubmit:', error);
      toast({
        title: "Error",
        description: "Failed to reschedule follow-up. Please try again.",
        variant: "destructive",
      });
    }
  };
  
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Reschedule Follow-up</DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="nextCallDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>New Follow-up Date</FormLabel>
                  <StepDatePicker date={field.value} setDate={field.onChange} />
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter details about the follow-up"
                      className="min-h-[120px]"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" type="button" onClick={onClose}>
                Cancel
              </Button>
              <Button type="submit">
                Reschedule Follow-up
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
