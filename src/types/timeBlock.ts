export interface TimeBlock {
  id: string;
  name: string;
  blocks: number; // Number of 7.5-minute blocks
  startTime?: Date;
  date?: Date;
  color?: string;
}

export interface ScheduledBlock extends TimeBlock {
  startTime: Date;
  date: Date;
}

export interface CalendarDay {
  date: Date;
  blocks: ScheduledBlock[];
  isCurrentMonth: boolean;
}