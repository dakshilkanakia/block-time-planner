import { useState, useMemo, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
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

// Local types to avoid `any` and make the component strongly typed
type BlockWithLocalEnd = ScheduledBlock & { localEndTime: Date };

type Slot = {
  start: Date;
  end: Date;
  index: number;
  block?: BlockWithLocalEnd;
  isOccupied?: boolean;
};

type HourData = {
  hour: number;
  hourStart: Date;
  hourEnd: Date;
  blocks: BlockWithLocalEnd[];
  slots: Slot[];
};

type FreePeriod = { start: Date; end: Date; blocks: number };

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
const generateHourSlots = (hour: number, date: Date, timezone: string): Slot[] => {
  const slots: Slot[] = [];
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
  const dayBlocks = useMemo<BlockWithLocalEnd[]>(() => {
    const selectedKey = format(selectedDate, 'yyyy-MM-dd');
    return scheduledBlocks
      .filter(block => {
        if (!block.date || !block.startTime) return false;
        const blockKey = typeof block.date === 'string'
          ? block.date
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
  const hourlyStructure = useMemo<HourData[]>(() => {
    const hours: HourData[] = [];
    
    for (let hour = 0; hour < 24; hour++) {
      const hourStart = new Date(selectedDate);
      hourStart.setHours(hour, 0, 0, 0);
      const hourEnd = new Date(selectedDate);
      hourEnd.setHours(hour, 59, 59, 999);
      
      // Find blocks that overlap with this hour
      const hourBlocks = dayBlocks.filter((block) => {
        const blockStart = block.startTime;
        const blockEnd = block.localEndTime;
        return blockStart < hourEnd && blockEnd > hourStart;
      });
      
      const slots = generateHourSlots(hour, selectedDate, timezone);
      const hourData: HourData = {
        hour,
        hourStart,
        hourEnd,
        blocks: hourBlocks,
        slots: slots.map((slot) => {
          const slotBlock = hourBlocks.find((block) => {
            // Check if the slot overlaps with the block
            return slot.start < block.localEndTime && slot.end > block.startTime;
          }) as BlockWithLocalEnd | undefined;
          return {
            ...slot,
            block: slotBlock,
            isOccupied: !!slotBlock,
          };
        }),
      };
      
      hours.push(hourData);
    }
    
    return hours;
  }, [dayBlocks, selectedDate, timezone]);

  // Find continuous free periods
  const findFreePeriodsInHour = (hourData: HourData): FreePeriod[] => {
    const freePeriods: FreePeriod[] = [];
    let currentFreeStart: Date | null = null;
    let currentFreeCount = 0;

    hourData.slots.forEach((slot, index) => {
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
            blocks: currentFreeCount,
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
        blocks: currentFreeCount,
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

  // Edge-swipe back gesture (left-edge to right)
  const swipeActiveRef = useRef(false);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const [swipeX, setSwipeX] = useState(0);
  const [isSwiping, setIsSwiping] = useState(false);

  const handleTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    // Only activate if touch starts very close to the left edge
    if (t.clientX <= 24) {
      swipeActiveRef.current = true;
      startXRef.current = t.clientX;
      startYRef.current = t.clientY;
      setIsSwiping(true);
    } else {
      swipeActiveRef.current = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    // Allow vertical scroll; we only evaluate on end
    // But if movement is strongly vertical, cancel gesture
    if (!swipeActiveRef.current) return;
    const t = e.touches[0];
    const dx = t.clientX - startXRef.current;
    const dy = Math.abs(t.clientY - startYRef.current);
    // If user moves mostly vertical early, cancel swipe
    if (dy > 40 && dx < 30) {
      swipeActiveRef.current = false;
      setIsSwiping(false);
      setSwipeX(0);
      return;
    }
    // Track horizontal drag (only to the right)
    setSwipeX(Math.max(0, dx));
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!swipeActiveRef.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - startXRef.current;
    const dy = Math.abs(t.clientY - startYRef.current);
    swipeActiveRef.current = false;
    // Trigger back if horizontal swipe right exceeds threshold and not too vertical
    if (dx > 60 && dy < 60) {
      // Animate off-screen to the right then navigate back
      setIsSwiping(false);
      setSwipeX(window.innerWidth);
      setTimeout(() => {
        setSwipeX(0);
        onBackToCalendar();
      }, 200);
    } else {
      // Animate back to original position
      setIsSwiping(false);
      setSwipeX(0);
    }
  };

  return (
    <Card
      className="bg-gradient-card shadow-soft border-0"
      style={{
        transform: `translateX(${swipeX}px)`,
        transition: isSwiping ? 'none' : 'transform 200ms ease',
      }}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      <CardHeader className="pb-2 sm:pb-3">
        {/* Row 1: Back | Date (center) | 12/24h */}
        <div className="flex items-center justify-between gap-2">
          <Button 
            variant="outline" 
            size="sm"
            onClick={onBackToCalendar}
            className="flex items-center gap-2 text-xs sm:text-sm"
          >
            <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4" />
          </Button>
          <CardTitle className="flex items-center gap-2 text-foreground text-xs sm:text-base text-center flex-1 justify-center">
            <Clock className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="hidden sm:inline">{format(selectedDate, "EEEE, MMM d")}</span>
            <span className="sm:hidden">{format(selectedDate, "MMM d")}</span>
          </CardTitle>
          <div className="flex items-center gap-2">
            <span className="text-[11px] sm:text-xs text-muted-foreground">12h</span>
            <Switch checked={is24Hour} onCheckedChange={setIs24Hour} />
            <span className="text-[11px] sm:text-xs text-muted-foreground">24h</span>
          </div>
        </div>
        {/* Row 2: Timezone */}
        <div className="mt-2 w-full">
          <Select value={timezone} onValueChange={setTimezone}>
            <SelectTrigger className="w-full text-xs sm:text-sm">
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
        </div>
      </CardHeader>
      <CardContent className="p-3 sm:p-6">
        <div
          className="space-y-2 overflow-y-auto mobile-scroll"
          style={{ maxHeight: 'calc(100dvh - 56px - 200px - env(safe-area-inset-bottom))' }}
        >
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