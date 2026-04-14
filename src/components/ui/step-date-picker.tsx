import * as React from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Step = "year" | "month" | "day";

interface StepDatePickerProps {
  date?: Date;
  setDate: (date?: Date) => void;
  fromYear?: number;
  toYear?: number;
}

const monthNames = [
  "January","February","March","April","May","June",
  "July","August","September","October","November","December"
];

export function StepDatePicker({ date, setDate, fromYear = 1950, toYear = new Date().getFullYear() + 10 }: StepDatePickerProps) {
  const [open, setOpen] = React.useState(false);
  const initial = date ?? new Date();
  const [step, setStep] = React.useState<Step>("year");
  const [year, setYear] = React.useState<number>(initial.getFullYear());
  const [month, setMonth] = React.useState<number>(initial.getMonth());

  const years = React.useMemo(() => {
    const ys: number[] = [];
    for (let y = toYear; y >= fromYear; y--) ys.push(y);
    return ys;
  }, [fromYear, toYear]);

  const handleSelectYear = (y: number) => {
    setYear(y);
    setStep("month");
  };

  const handleSelectMonth = (m: number) => {
    setMonth(m);
    setStep("day");
  };

  const handleSelectDay = (d?: Date) => {
    if (!d) return;
    setDate(d);
    setOpen(false);
    setStep("year");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={"outline"}
          className={cn(
            "w-full justify-start text-left font-normal",
            !date && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {date ? format(date, "PPP") : <span>Pick a date</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        {step === "year" && (
          <div className="p-3 w-[280px] max-h-[260px] overflow-auto grid grid-cols-3 gap-2">
            {years.map((y) => (
              <Button key={y} variant="ghost" className={cn("h-8 justify-center", y === year && "bg-accent")}
                onClick={() => handleSelectYear(y)}>
                {y}
              </Button>
            ))}
          </div>
        )}
        {step === "month" && (
          <div className="p-3 w-[280px]">
            <div className="flex items-center justify-between px-1 pb-2">
              <Button variant="ghost" size="sm" onClick={() => setStep("year")}>Back</Button>
              <div className="text-sm font-medium">{year}</div>
              <div className="w-14" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {monthNames.map((name, idx) => (
                <Button key={name} variant="ghost" className={cn("h-8 justify-center", idx === month && "bg-accent")}
                  onClick={() => handleSelectMonth(idx)}>
                  {name}
                </Button>
              ))}
            </div>
          </div>
        )}
        {step === "day" && (
          <div className="p-1">
            <div className="flex items-center justify-between px-3 pt-2 pb-1">
              <Button variant="ghost" size="sm" onClick={() => setStep("month")}>Back</Button>
              <div className="text-sm font-medium">{monthNames[month]} {year}</div>
              <div className="w-14" />
            </div>
            <Calendar
              mode="single"
              month={new Date(year, month, 1)}
              selected={date}
              onSelect={handleSelectDay}
              showOutsideDays
              enableCaptionDropdowns={false}
              className="p-3"
            />
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}


