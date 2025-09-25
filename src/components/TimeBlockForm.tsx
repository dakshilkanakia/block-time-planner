import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { CalendarIcon, Clock, Plus, RotateCcw } from "lucide-react";
import { format } from "date-fns";
import { TimeBlock } from "@/types/timeBlock";

interface TimeBlockFormProps {
  onAddBlock: (block: TimeBlock) => void;
}

// Convert local time to UTC for storage
const toUTCTime = (localDate: Date, timeString: string): Date => {
  const [hours, minutes] = timeString.split(':').map(Number);
  const localDateTime = new Date(localDate);
  localDateTime.setHours(hours, minutes, 0, 0);
  
  // Convert to UTC by adjusting for timezone offset
  const utcTime = new Date(localDateTime.getTime() - (localDateTime.getTimezoneOffset() * 60000));
  return utcTime;
};

const TimeBlockForm = ({ onAddBlock }: TimeBlockFormProps) => {
  const [name, setName] = useState("");
  const [blocks, setBlocks] = useState<number>(1);
  const [blocksInput, setBlocksInput] = useState<string>("1");
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState("");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState<string>("daily");

  // Generate recurring dates
  const generateRecurringDates = (startDate: Date, frequency: string, count: number): Date[] => {
    const dates = [startDate];
    const currentDate = new Date(startDate);
    
    for (let i = 1; i < count; i++) {
      const nextDate = new Date(currentDate);
      
      switch (frequency) {
        case 'daily':
          nextDate.setDate(currentDate.getDate() + 1);
          break;
        case 'weekly':
          nextDate.setDate(currentDate.getDate() + 7);
          break;
        case 'monthly':
          nextDate.setDate(currentDate.getDate() + 28); // 4 weeks
          break;
      }
      
      dates.push(new Date(nextDate));
      currentDate.setTime(nextDate.getTime());
    }
    
    return dates;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) return;

    let startTime: Date | undefined;
    
    if (date && time) {
      startTime = toUTCTime(date, time);
    }

    const baseColor = `hsl(${Math.random() * 360}, 65%, 55%)`;

    if (isRecurring && date && time) {
      // Create recurring blocks
      const recurringCounts = { daily: 30, weekly: 4, monthly: 12 };
      const count = recurringCounts[recurringFrequency as keyof typeof recurringCounts];
      const recurringDates = generateRecurringDates(date, recurringFrequency, count);
      
      recurringDates.forEach((recurringDate, index) => {
        const recurringStartTime = toUTCTime(recurringDate, time);
        const newBlock: TimeBlock = {
          id: crypto.randomUUID(),
          name: name.trim(),
          blocks,
          date: recurringDate,
          startTime: recurringStartTime,
          color: baseColor
        };
        onAddBlock(newBlock);
      });
    } else {
      // Create single block
      const newBlock: TimeBlock = {
        id: crypto.randomUUID(),
        name: name.trim(),
        blocks,
        date,
        startTime,
        color: baseColor
      };
      onAddBlock(newBlock);
    }
    
    // Reset form
    setName("");
    setBlocks(1);
    setBlocksInput("1");
    setDate(undefined);
    setTime("");
    setIsRecurring(false);
    setRecurringFrequency("daily");
  };

  const totalMinutes = blocks * 7.5;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  // Check if recurring is enabled (requires both date and time)
  const canRecur = !!(date && time);
  
  // Get recurring preview
  const getRecurringPreview = () => {
    if (!isRecurring || !date || !time) return "";
    
    const counts = { daily: 30, weekly: 4, monthly: 12 };
    const count = counts[recurringFrequency as keyof typeof counts];
    const endDate = new Date(date);
    
    switch (recurringFrequency) {
      case 'daily':
        endDate.setDate(date.getDate() + count - 1);
        break;
      case 'weekly':
        endDate.setDate(date.getDate() + (count - 1) * 7);
        break;
      case 'monthly':
        endDate.setDate(date.getDate() + (count - 1) * 28);
        break;
    }
    
    return `${count} instances from ${format(date, "MMM d")} to ${format(endDate, "MMM d")}`;
  };

  return (
    <Card className="bg-gradient-card shadow-soft border-0">
      <CardHeader className="pb-3 sm:pb-4">
        <CardTitle className="flex items-center gap-2 text-foreground text-lg sm:text-xl">
          <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
          Schedule Time Block
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4 sm:p-6">
        <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Task Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter task or activity name"
              className="no-zoom"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="blocks">Time Blocks (7.5 min each)</Label>
            <div className="flex items-center gap-2 sm:gap-3">
              <Input
                id="blocks"
                type="number"
                min="1"
                max="192"
                value={blocksInput}
                onChange={(e) => {
                  const value = e.target.value;
                  setBlocksInput(value);
                  
                  const numValue = parseInt(value);
                  if (!isNaN(numValue) && numValue >= 1 && numValue <= 192) {
                    setBlocks(numValue);
                  }
                }}
                onBlur={() => {
                  if (blocksInput === '' || parseInt(blocksInput) < 1) {
                    setBlocksInput("1");
                    setBlocks(1);
                  }
                }}
                className="w-20 sm:w-24 no-zoom"
              />
              <div className="flex items-center gap-1 text-xs sm:text-sm text-muted-foreground">
                <Clock className="w-3 h-3 sm:w-4 sm:h-4" />
                <span>
                  {hours > 0 && `${hours}h `}
                  {minutes > 0 && `${minutes}m`}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <div className="space-y-2">
              <Label className="text-sm">Date (Optional)</Label>
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal text-sm",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                    {date ? format(date, "MMM d, yyyy") : "Any date"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(newDate) => {
                      setDate(newDate);
                      setIsCalendarOpen(false);
                    }}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>

            <div className="space-y-2">
              <Label htmlFor="time" className="text-sm">Time (Optional)</Label>
              <Input
                id="time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="Any time"
                className="text-sm no-zoom"
              />
            </div>
          </div>

          {/* Recurring Options */}
          {canRecur && (
            <div className="space-y-3 p-3 bg-secondary/20 rounded-lg border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-primary" />
                  <Label htmlFor="recurring" className="text-sm font-medium">
                    Make this recurring
                  </Label>
                </div>
                <Switch
                  id="recurring"
                  checked={isRecurring}
                  onCheckedChange={setIsRecurring}
                />
              </div>
              
              {isRecurring && (
                <div className="space-y-2">
                  <Label className="text-sm">Repeat frequency</Label>
                  <Select value={recurringFrequency} onValueChange={setRecurringFrequency}>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Daily</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {getRecurringPreview() && (
                    <div className="text-xs text-muted-foreground bg-background/50 p-2 rounded">
                      {getRecurringPreview()}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <Button type="submit" className="w-full bg-gradient-primary hover:opacity-90 transition-opacity">
            {isRecurring ? "Add Recurring Blocks" : "Add Time Block"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default TimeBlockForm;