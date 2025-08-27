import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { TimeBlock, ScheduledBlock } from "@/types/timeBlock";
import TimeBlockForm from "@/components/TimeBlockForm";
import TimeBlockCalendar from "@/components/TimeBlockCalendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Calendar, Trash2, Target, LogOut, User } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([]);

  const handleSignOut = async () => {
    await signOut();
    toast({
      title: "Signed out",
      description: "You've been successfully signed out.",
    });
  };

  const handleAddBlock = (newBlock: TimeBlock) => {
    setTimeBlocks(prev => [...prev, newBlock]);
  };

  const handleDeleteBlock = (id: string) => {
    setTimeBlocks(prev => prev.filter(block => block.id !== id));
  };

  const scheduledBlocks: ScheduledBlock[] = timeBlocks.filter(
    (block): block is ScheduledBlock => !!(block.date && block.startTime)
  );

  const unscheduledBlocks = timeBlocks.filter(block => !block.date || !block.startTime);

  const totalScheduledBlocks = scheduledBlocks.reduce((total, block) => total + block.blocks, 0);
  const totalScheduledMinutes = totalScheduledBlocks * 7.5;
  const scheduledHours = Math.floor(totalScheduledMinutes / 60);
  const scheduledMinutesRemainder = totalScheduledMinutes % 60;

  return (
    <div className="min-h-screen bg-gradient-hero">
      <div className="container mx-auto p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="text-center flex-1 space-y-2">
            <h1 className="text-4xl font-bold text-foreground">
              Time Block Planner
            </h1>
            <p className="text-muted-foreground text-lg">
              Organize your day in 7.5-minute precision blocks
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <User className="w-4 h-4" />
              <span>{user?.email}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              className="flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="bg-gradient-card shadow-soft border-0">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Target className="w-8 h-8 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Total Blocks</p>
                  <p className="text-2xl font-bold">{timeBlocks.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-soft border-0">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Calendar className="w-8 h-8 text-success" />
                <div>
                  <p className="text-sm text-muted-foreground">Scheduled</p>
                  <p className="text-2xl font-bold">{scheduledBlocks.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-soft border-0">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <Clock className="w-8 h-8 text-accent" />
                <div>
                  <p className="text-sm text-muted-foreground">Scheduled Time</p>
                  <p className="text-2xl font-bold">
                    {scheduledHours > 0 && `${scheduledHours}h `}
                    {scheduledMinutesRemainder > 0 && `${scheduledMinutesRemainder}m`}
                    {totalScheduledMinutes === 0 && '0m'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form */}
          <div className="lg:col-span-1">
            <TimeBlockForm onAddBlock={handleAddBlock} />
          </div>

          {/* Calendar */}
          <div className="lg:col-span-2">
            <TimeBlockCalendar scheduledBlocks={scheduledBlocks} />
          </div>
        </div>

        {/* Time Blocks List */}
        {timeBlocks.length > 0 && (
          <div className="space-y-4">
            {unscheduledBlocks.length > 0 && (
              <Card className="bg-gradient-card shadow-soft border-0">
                <CardHeader>
                  <CardTitle className="text-foreground">Unscheduled Blocks</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3">
                    {unscheduledBlocks.map(block => {
                      const totalMinutes = block.blocks * 7.5;
                      const hours = Math.floor(totalMinutes / 60);
                      const minutes = totalMinutes % 60;
                      
                      return (
                        <div 
                          key={block.id}
                          className="flex items-center justify-between p-3 rounded-lg border bg-background/50"
                        >
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: block.color }}
                            />
                            <span className="font-medium">{block.name}</span>
                            <Badge variant="outline">
                              {block.blocks} blocks ({hours > 0 && `${hours}h `}{minutes > 0 && `${minutes}m`})
                            </Badge>
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeleteBlock(block.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}

            {scheduledBlocks.length > 0 && (
              <Card className="bg-gradient-card shadow-soft border-0">
                <CardHeader>
                  <CardTitle className="text-foreground">Scheduled Blocks</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3">
                    {scheduledBlocks.map(block => {
                      const totalMinutes = block.blocks * 7.5;
                      const hours = Math.floor(totalMinutes / 60);
                      const minutes = totalMinutes % 60;
                      
                      return (
                        <div 
                          key={block.id}
                          className="flex items-center justify-between p-3 rounded-lg border bg-background/50"
                        >
                          <div className="flex items-center gap-3">
                            <div 
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: block.color }}
                            />
                            <span className="font-medium">{block.name}</span>
                            <Badge variant="outline">
                              {block.blocks} blocks ({hours > 0 && `${hours}h `}{minutes > 0 && `${minutes}m`})
                            </Badge>
                            {block.date && (
                              <Badge variant="secondary">
                                {format(block.date, "MMM d")}
                                {block.startTime && ` at ${format(block.startTime, "h:mm a")}`}
                              </Badge>
                            )}
                          </div>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleDeleteBlock(block.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;