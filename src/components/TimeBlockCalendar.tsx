import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, startOfWeek, endOfWeek } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { ScheduledBlock } from "@/types/timeBlock";
import { cn } from "@/lib/utils";
import DayView from "./DayView";

interface TimeBlockCalendarProps {
  scheduledBlocks: ScheduledBlock[];
  onDayViewChange?: (isDayView: boolean) => void;
}

const TimeBlockCalendar = ({ scheduledBlocks, onDayViewChange }: TimeBlockCalendarProps) => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [selectedDay, setSelectedDay] = useState<Date | null>(null);
  
  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const calendarStart = startOfWeek(monthStart);
  const calendarEnd = endOfWeek(monthEnd);
  
  const calendarDays = eachDayOfInterval({
    start: calendarStart,
    end: calendarEnd
  });

  const getBlocksForDay = (date: Date) => {
    const dayKey = format(date, 'yyyy-MM-dd');
    return scheduledBlocks.filter(block => {
      if (!block.date) return false;
      const blockKey = typeof (block.date as any) === 'string'
        ? (block.date as any as string)
        : formatInTimeZone(block.date as Date, 'UTC', 'yyyy-MM-dd');
      return blockKey === dayKey;
    });
  };

  const getTotalBlocksForDay = (date: Date) => {
    const dayBlocks = getBlocksForDay(date);
    return dayBlocks.reduce((total, block) => total + block.blocks, 0);
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentDate(prev => 
      direction === 'prev' ? subMonths(prev, 1) : addMonths(prev, 1)
    );
  };

  const handleDayClick = (day: Date) => {
    setSelectedDay(day);
    onDayViewChange?.(true);
  };

  const handleBackToCalendar = () => {
    setSelectedDay(null);
    onDayViewChange?.(false);
  };

  // If a day is selected, show the day view
  if (selectedDay) {
    return (
      <DayView
        selectedDate={selectedDay}
        scheduledBlocks={scheduledBlocks}
        onBackToCalendar={handleBackToCalendar}
      />
    );
  }

  return (
    <Card className="bg-gradient-card shadow-soft border-0">
      <CardHeader className="pb-3 sm:pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2 text-foreground text-lg sm:text-xl">
            <CalendarIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="text-sm sm:text-base">{format(currentDate, "MMMM yyyy")}</span>
          </CardTitle>
          <div className="flex gap-1">
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigateMonth('prev')}
              className="h-8 w-8 sm:h-9 sm:w-9 p-0"
            >
              <ChevronLeft className="w-3 h-3 sm:w-4 sm:h-4" />
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => navigateMonth('next')}
              className="h-8 w-8 sm:h-9 sm:w-9 p-0"
            >
              <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-3 sm:p-6">
        <div className="grid grid-cols-7 gap-1 mb-3 sm:mb-4">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="text-center text-xs sm:text-sm font-medium text-muted-foreground p-1 sm:p-2">
              {day}
            </div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-1">
          {calendarDays.map(day => {
            const dayBlocks = getBlocksForDay(day);
            const totalBlocks = getTotalBlocksForDay(day);
            const isCurrentMonth = isSameMonth(day, currentDate);
            const isToday = isSameDay(day, new Date());
            
            return (
              <div
                key={day.toISOString()}
                className={cn(
                  "min-h-[60px] sm:min-h-[80px] p-1 sm:p-2 border border-border/50 rounded-lg transition-colors cursor-pointer hover:bg-secondary/30 touch-manipulation",
                  isCurrentMonth ? "bg-background/50" : "bg-muted/30",
                  isToday && "ring-2 ring-primary/50",
                  dayBlocks.length > 0 && "bg-secondary/20"
                )}
                onClick={() => handleDayClick(day)}
              >
                <div className="flex flex-col h-full">
                  <span className={cn(
                    "text-xs sm:text-sm font-medium mb-1",
                    isCurrentMonth ? "text-foreground" : "text-muted-foreground",
                    isToday && "text-primary font-bold"
                  )}>
                    {format(day, "d")}
                  </span>
                  
                  {dayBlocks.length > 0 && (
                    <div className="space-y-1 flex-1">
                      {dayBlocks.slice(0, 1).map(block => (
                        <div
                          key={block.id}
                          className="text-xs p-1 rounded truncate"
                          style={{ backgroundColor: block.color + '20', color: block.color }}
                        >
                          {block.name}
                        </div>
                      ))}
                      {dayBlocks.length > 1 && (
                        <div className="text-xs text-muted-foreground">
                          +{dayBlocks.length - 1} more
                        </div>
                      )}
                      {totalBlocks > 0 && (
                        <Badge variant="secondary" className="text-xs hidden sm:inline-flex">
                          {totalBlocks} blocks
                        </Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
};

export default TimeBlockCalendar;