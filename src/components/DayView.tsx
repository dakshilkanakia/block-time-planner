import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Clock, Globe } from "lucide-react";
import { format, parseISO, startOfDay, addMinutes, isSameHour, isWithinInterval } from "date-fns";
import { toZonedTime, fromZonedTime, formatInTimeZone } from "date-fns-tz";
import { ScheduledBlock } from "@/types/timeBlock";
import { cn } from "@/lib/utils";

interface DayViewProps {
  selectedDate: Date;
  scheduledBlocks: ScheduledBlock[];
  onBackToCalendar: () => void;
}

const COMMON_TIMEZONES = [
  'America/New_York',
  'America/Chicago', 
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Australia/Sydney',
  'UTC'
];

// Convert UTC time to specified timezone
const convertToTimezone = (utcTime: Date, timezone: string): Date => {
  return toZonedTime(utcTime, timezone);
};

// Generate 7.5-minute slots for an hour in specified timezone
const generateHourSlots = (hour: number, date: Date, timezone: string) => {
  const slots = [];
  const hourStart = new Date(date);
  hourStart.setHours(hour, 0, 0, 0);
  
  for (let i = 0; i < 8; i++) {
    const slotStart = addMinutes(hourStart, i * 7.5);
    slots.push({
      start: slotStart,
      end: addMinutes(slotStart, 7.5),
      index: i
    });
  }
  return slots;
};

const DayView = ({ selectedDate, scheduledBlocks, onBackToCalendar }: DayViewProps) => {
  const [is24Hour, setIs24Hour] = useState(false);
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone);
  
  // Filter blocks for the selected date and convert to specified timezone
  const dayBlocks = useMemo(() => {
    const selectedKey = format(selectedDate, 'yyyy-MM-dd');
    return scheduledBlocks
      .filter(block => {
        if (!block.date || !block.startTime) return false;
        const blockKey = typeof (block.date as any) === 'string'
          ? (block.date as any as string)
          : formatInTimeZone(block.date as Date, 'UTC', 'yyyy-MM-dd');
        return blockKey === selectedKey;
      })
      .map(block => {
        const zonedStartTime = convertToTimezone(block.startTime, timezone);
        const zonedEndTime = convertToTimezone(addMinutes(block.startTime, block.blocks * 7.5), timezone);
        return {
          ...block,
          startTime: zonedStartTime,
          localEndTime: zonedEndTime
        } as ScheduledBlock & { localEndTime: Date };
      });
  }, [scheduledBlocks, selectedDate, timezone]);

  // Generate 24-hour structure
  const hourlyStructure = useMemo(() => {
    const hours = [];
    
    for (let hour = 0; hour < 24; hour++) {
      const hourStart = new Date(selectedDate);
      hourStart.setHours(hour, 0, 0, 0);
      const hourEnd = new Date(selectedDate);
      hourEnd.setHours(hour, 59, 59, 999);
      
      // Find blocks that overlap with this hour
      const hourBlocks = dayBlocks.filter(block => {
        const blockStart = block.startTime;
        const blockEnd = block.localEndTime;
        return blockStart < hourEnd && blockEnd > hourStart;
      });
      
      const slots = generateHourSlots(hour, selectedDate, timezone);
      const hourData = {
        hour,
        hourStart,
        hourEnd,
        blocks: hourBlocks,
        slots: slots.map(slot => {
          const slotBlock = hourBlocks.find(block => {
            // Check if the slot overlaps with the block
            return slot.start < block.localEndTime && slot.end > block.startTime;
          });
          return {
            ...slot,
            block: slotBlock,
            isOccupied: !!slotBlock
          };
        })
      };
      
      hours.push(hourData);
    }
    
    return hours;
  }, [dayBlocks, selectedDate]);

  // Find continuous free periods
  const findFreePeriodsInHour = (hourData: any) => {
    const freePeriods = [];
    let currentFreeStart = null;
    let currentFreeCount = 0;
    
    hourData.slots.forEach((slot: any, index: number) => {
      if (!slot.isOccupied) {
        if (currentFreeStart === null) {
          currentFreeStart = slot.start;
        }
        currentFreeCount++;
      } else {
        if (currentFreeStart && currentFreeCount > 0) {
          freePeriods.push({
            start: currentFreeStart,
            end: hourData.slots[index - 1].end,
            blocks: currentFreeCount
          });
        }
        currentFreeStart = null;
        currentFreeCount = 0;
      }
    });
    
    // Handle case where hour ends with free time
    if (currentFreeStart && currentFreeCount > 0) {
      freePeriods.push({
        start: currentFreeStart,
        end: hourData.slots[hourData.slots.length - 1].end,
        blocks: currentFreeCount
      });
    }
    
    return freePeriods;
  };

  const formatTime = (date: Date) => {
    if (is24Hour) {
      return format(date, "HH:mm");
    }
    return format(date, "h:mm a");
  };

  const formatHour = (hour: number) => {
    // Build a date on the selected day to avoid DST issues
    const date = new Date(selectedDate);
    date.setHours(hour, 0, 0, 0);
    if (is24Hour) {
      return format(date, "HH:00");
    }
    return format(date, "h a");
  };

  return (
    <Card className="bg-gradient-card shadow-soft border-0">
      <CardHeader className="pb-3 sm:pb-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3">
            <Button 
              variant="outline" 
              size="sm"
              onClick={onBackToCalendar}
              className="flex items-center gap-2 text-xs sm:text-sm"
            >
              <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" />
              Back
            </Button>
            <CardTitle className="flex items-center gap-2 text-foreground text-sm sm:text-base">
              <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
              <span className="hidden sm:inline">{format(selectedDate, "EEEE, MMMM d, yyyy")}</span>
              <span className="sm:hidden">{format(selectedDate, "MMM d")}</span>
            </CardTitle>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Select value={timezone} onValueChange={setTimezone}>
              <SelectTrigger className="w-full sm:w-[140px] lg:w-[180px] text-xs sm:text-sm">
                <Globe className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COMMON_TIMEZONES.map((tz) => (
                  <SelectItem key={tz} value={tz} className="text-xs sm:text-sm">
                    {tz.replace('_', ' ')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIs24Hour(!is24Hour)}
              className="text-xs px-2 sm:px-3"
            >
              {is24Hour ? "12h" : "24h"}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-3 sm:p-6">
        <div className="space-y-2 max-h-[500px] sm:max-h-[600px] overflow-y-auto mobile-scroll">
          {hourlyStructure.map((hourData) => {
            const hasBlocks = hourData.blocks.length > 0;
            const freePeriods = findFreePeriodsInHour(hourData);
            
            return (
              <div
                key={hourData.hour}
                className={cn(
                  "border border-border/50 rounded-lg p-2 sm:p-3",
                  hasBlocks ? "bg-secondary/10" : "bg-background/50"
                )}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                  <h3 className="font-semibold text-foreground text-sm sm:text-base">
                    {formatHour(hourData.hour)} - {formatHour((hourData.hour + 1) % 24)}
                  </h3>
                  {!hasBlocks && (
                    <Badge variant="secondary" className="text-xs self-start sm:self-center">
                      Available: 8 blocks (60 min)
                    </Badge>
                  )}
                </div>
                
                {hasBlocks ? (
                  <div className="space-y-1">
                    {/* Show scheduled blocks */}
                    {hourData.blocks.map((block) => (
                      <div
                        key={block.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-2 rounded border gap-2"
                        style={{ 
                          backgroundColor: block.color + '20', 
                          borderColor: block.color + '40' 
                        }}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                          <span className="text-xs sm:text-sm font-medium" style={{ color: block.color }}>
                            {formatTime(block.startTime)} - {formatTime(block.localEndTime)}
                          </span>
                          <span className="text-xs sm:text-sm text-foreground">{block.name}</span>
                        </div>
                        <Badge variant="outline" className="text-xs self-start sm:self-center">
                          {block.blocks} blocks
                        </Badge>
                      </div>
                    ))}
                    
                    {/* Show free periods within the hour */}
                    {freePeriods.map((period, index) => (
                      <div
                        key={`free-${index}`}
                        className="flex flex-col sm:flex-row sm:items-center justify-between p-2 rounded bg-muted/30 border border-muted gap-2"
                      >
                        <span className="text-xs sm:text-sm text-muted-foreground">
                          Available: {formatTime(period.start)} - {formatTime(period.end)}
                        </span>
                        <Badge variant="secondary" className="text-xs self-start sm:self-center">
                          {period.blocks} blocks
                        </Badge>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-3 sm:py-4 text-muted-foreground">
                    <span className="text-xs sm:text-sm">No scheduled activities</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default DayView;