import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { CalendarIcon, Clock, Plus } from "lucide-react";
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
  const [date, setDate] = useState<Date>();
  const [time, setTime] = useState("");
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) return;

    let startTime: Date | undefined;
    
    if (date && time) {
      startTime = toUTCTime(date, time);
    }

    const newBlock: TimeBlock = {
      id: crypto.randomUUID(),
      name: name.trim(),
      blocks,
      date,
      startTime,
      color: `hsl(${Math.random() * 360}, 65%, 55%)`
    };

    onAddBlock(newBlock);
    
    // Reset form
    setName("");
    setBlocks(1);
    setDate(undefined);
    setTime("");
  };

  const totalMinutes = blocks * 7.5;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return (
    <Card className="bg-gradient-card shadow-soft border-0">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center gap-2 text-foreground">
          <Plus className="w-5 h-5" />
          Schedule Time Block
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Task Name</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter task or activity name"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="blocks">Time Blocks (7.5 min each)</Label>
            <div className="flex items-center gap-3">
              <Input
                id="blocks"
                type="number"
                min="1"
                max="192"
                value={blocks}
                onChange={(e) => setBlocks(Math.max(1, parseInt(e.target.value) || 1))}
                className="w-24"
              />
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Clock className="w-4 h-4" />
                <span>
                  {hours > 0 && `${hours}h `}
                  {minutes > 0 && `${minutes}m`}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Date (Optional)</Label>
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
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
              <Label htmlFor="time">Time (Optional)</Label>
              <Input
                id="time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                placeholder="Any time"
              />
            </div>
          </div>

          <Button type="submit" className="w-full bg-gradient-primary hover:opacity-90 transition-opacity">
            Add Time Block
          </Button>
        </form>
      </CardContent>
    </Card>
  );
};

export default TimeBlockForm;