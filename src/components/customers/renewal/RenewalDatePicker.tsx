
import * as React from "react";
import { format } from "date-fns";
import { CalendarIcon } from "lucide-react";
import { FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { StepDatePicker } from "@/components/ui/step-date-picker";
import { cn } from "@/lib/utils";

interface RenewalDatePickerProps {
  control: any;
}

export function RenewalDatePicker({ control }: RenewalDatePickerProps) {
  return (
    <FormField
      control={control}
      name="renewalDate"
      render={({ field }) => (
        <FormItem className="flex flex-col">
          <FormLabel>Next Renewal Date</FormLabel>
          <StepDatePicker date={field.value ? new Date(field.value) : undefined} setDate={field.onChange} />
          <FormMessage />
        </FormItem>
      )}
    />
  );
}
