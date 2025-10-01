import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { TimeBlock, ScheduledBlock } from "@/types/timeBlock";
import TimeBlockForm from "@/components/TimeBlockForm";
import TimeBlockCalendar from "@/components/TimeBlockCalendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Clock, Calendar, Trash2, Target, LogOut, User, Plus, List } from "lucide-react";
import { format } from "date-fns";
import { formatInTimeZone } from "date-fns-tz";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const { user, signOut } = useAuth();
  const { toast } = useToast();
  const [timeBlocks, setTimeBlocks] = useState<TimeBlock[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'calendar' | 'add' | 'blocks'>('calendar');
  const [isDayView, setIsDayView] = useState(false);

  // Load time blocks from Supabase on component mount
  useEffect(() => {
    if (user) {
      loadTimeBlocks();
    }
  }, [user]);

  const loadTimeBlocks = async () => {
    try {
      const { data, error } = await supabase
        .from('time_blocks')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const formattedBlocks: TimeBlock[] = data?.map(block => ({
        id: block.id,
        name: block.name,
        blocks: block.blocks,
        color: block.color,
        date: block.date ? new Date(`${block.date}T00:00:00Z`) : undefined,
        startTime: block.start_time ? new Date(block.start_time) : undefined,
      })) || [];

      setTimeBlocks(formattedBlocks);
    } catch (error) {
      console.error('Error loading time blocks:', error);
      toast({
        title: "Error",
        description: "Failed to load time blocks.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    toast({
      title: "Signed out",
      description: "You've been successfully signed out.",
    });
  };

  const handleAddBlock = async (newBlock: TimeBlock) => {
    try {
      const { data, error } = await supabase
        .from('time_blocks')
        .insert({
          user_id: user?.id,
          name: newBlock.name,
          blocks: newBlock.blocks,
          color: newBlock.color,
          date: newBlock.date ? formatInTimeZone(newBlock.date, 'UTC', 'yyyy-MM-dd') : null,
          start_time: newBlock.startTime ? newBlock.startTime.toISOString() : null,
        })
        .select()
        .single();

      if (error) throw error;

      const formattedBlock: TimeBlock = {
        id: data.id,
        name: data.name,
        blocks: data.blocks,
        color: data.color,
        date: data.date ? new Date(`${data.date}T00:00:00Z`) : undefined,
        startTime: data.start_time ? new Date(data.start_time) : undefined,
      };

      setTimeBlocks(prev => [formattedBlock, ...prev]);
      
      toast({
        title: "Time block added",
        description: `"${newBlock.name}" has been scheduled.`,
      });
    } catch (error) {
      console.error('Error adding time block:', error);
      toast({
        title: "Error",
        description: "Failed to add time block.",
        variant: "destructive"
      });
    }
  };

  const handleDeleteBlock = async (id: string) => {
    try {
      const { error } = await supabase
        .from('time_blocks')
        .delete()
        .eq('id', id)
        .eq('user_id', user?.id);

      if (error) throw error;

      setTimeBlocks(prev => prev.filter(block => block.id !== id));
      
      toast({
        title: "Time block deleted",
        description: "The time block has been removed.",
      });
    } catch (error) {
      console.error('Error deleting time block:', error);
      toast({
        title: "Error",
        description: "Failed to delete time block.",
        variant: "destructive"
      });
    }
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
      {isLoading ? (
        <div className="container mx-auto p-6 flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">Loading your time blocks...</p>
          </div>
        </div>
      ) : (
        <>
        {/* Mobile content (tabs) */}
        <div className={`block md:hidden pb-20 ${activeTab === 'calendar' && isDayView ? 'h-screen overflow-hidden' : ''}` }>
          <div className="container mx-auto p-4 pt-6 space-y-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 3rem)' }}>
            {/* Header */}
            {activeTab !== 'calendar' && (
              <div className="flex items-center justify-between">
                <h1 className="text-xl font-bold">Time Block Planner</h1>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSignOut}
                  className="flex items-center gap-2 text-xs"
                >
                  <LogOut className="w-3 h-3" />
                  Out
                </Button>
              </div>
            )}

            {/* Conditional sections by tab */}
            {activeTab === 'calendar' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-2">
                {!isDayView && (
                  <div className="grid grid-cols-3 gap-2">
                    <Card className="border-0">
                      <CardContent className="p-3">
                        <div className="text-center">
                          <p className="text-[11px] text-muted-foreground">Total</p>
                          <p className="text-lg font-bold">{timeBlocks.length}</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="border-0">
                      <CardContent className="p-3">
                        <div className="text-center">
                          <p className="text-[11px] text-muted-foreground">Scheduled</p>
                          <p className="text-lg font-bold">{scheduledBlocks.length}</p>
                        </div>
                      </CardContent>
                    </Card>
                    <Card className="border-0">
                      <CardContent className="p-3">
                        <div className="text-center">
                          <p className="text-[11px] text-muted-foreground">Time</p>
                          <p className="text-lg font-bold">
                            {scheduledHours > 0 && `${scheduledHours}h `}
                            {scheduledMinutesRemainder > 0 && `${scheduledMinutesRemainder}m`}
                            {totalScheduledMinutes === 0 && '0m'}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
                )}
                <TimeBlockCalendar scheduledBlocks={scheduledBlocks} onDayViewChange={setIsDayView} />
              </div>
            )}

            {activeTab === 'add' && (
              <div className="animate-in fade-in slide-in-from-right-2">
                <TimeBlockForm onAddBlock={handleAddBlock} />
              </div>
            )}

            {activeTab === 'blocks' && (
              <div className="space-y-4 animate-in fade-in slide-in-from-right-2">
                {/* Mini stats */}
                <div className="grid grid-cols-2 gap-2">
                  <Card className="border-0">
                    <CardContent className="p-3">
                      <div className="text-center">
                        <p className="text-[11px] text-muted-foreground">Scheduled</p>
                        <p className="text-lg font-bold">{scheduledBlocks.length}</p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card className="border-0">
                    <CardContent className="p-3">
                      <div className="text-center">
                        <p className="text-[11px] text-muted-foreground">Unscheduled</p>
                        <p className="text-lg font-bold">{unscheduledBlocks.length}</p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Lists */}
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
                            <div key={block.id} className="flex items-center justify-between p-3 rounded-lg border bg-background/50">
                              <div className="flex items-center gap-3">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: block.color }} />
                                <span className="font-medium">{block.name}</span>
                                <Badge variant="outline">
                                  {block.blocks} blocks ({hours > 0 && `${hours}h `}{minutes > 0 && `${minutes}m`})
                                </Badge>
                              </div>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Time Block</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete "{block.name}"? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteBlock(block.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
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
                            <div key={block.id} className="flex items-center justify-between p-3 rounded-lg border bg-background/50">
                              <div className="flex items-center gap-3">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: block.color }} />
                                <span className="font-medium">{block.name}</span>
                                <Badge variant="outline">
                                  {block.blocks} blocks ({hours > 0 && `${hours}h `}{minutes > 0 && `${minutes}m`})
                                </Badge>
                                {block.date && (
                                  <Badge variant="secondary">
                                    {formatInTimeZone(block.date, 'UTC', 'MMM d')}
                                    {block.startTime && ` at ${format(block.startTime, "h:mm a")}`}
                                  </Badge>
                                )}
                              </div>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive">
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Time Block</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete "{block.name}"? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => handleDeleteBlock(block.id)} className="bg-destructive hover:bg-destructive/90">Delete</AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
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

          {/* Bottom Nav */}
          <nav className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
            <div className="mx-auto max-w-md pt-2">
              <div className="grid grid-cols-3">
                <Button
                  variant="ghost"
                  className={`rounded-none py-3 flex flex-col gap-1 bg-transparent hover:bg-transparent focus-visible:ring-0 ${
                    activeTab === 'calendar'
                      ? 'text-primary hover:text-primary'
                      : 'text-foreground hover:text-foreground'
                  }`}
                  onClick={() => setActiveTab('calendar')}
                >
                  <Calendar className="w-5 h-5" />
                  <span className="text-[11px]">Calendar</span>
                </Button>
                <Button
                  variant="ghost"
                  className={`rounded-none py-3 flex flex-col gap-1 bg-transparent hover:bg-transparent focus-visible:ring-0 ${
                    activeTab === 'add'
                      ? 'text-primary hover:text-primary'
                      : 'text-foreground hover:text-foreground'
                  }`}
                  onClick={() => setActiveTab('add')}
                >
                  <Plus className="w-5 h-5" />
                  <span className="text-[11px]">Add</span>
                </Button>
                <Button
                  variant="ghost"
                  className={`rounded-none py-3 flex flex-col gap-1 bg-transparent hover:bg-transparent focus-visible:ring-0 ${
                    activeTab === 'blocks'
                      ? 'text-primary hover:text-primary'
                      : 'text-foreground hover:text-foreground'
                  }`}
                  onClick={() => setActiveTab('blocks')}
                >
                  <List className="w-5 h-5" />
                  <span className="text-[11px]">Blocks</span>
                </Button>
              </div>
            </div>
          </nav>
        </div>

        {/* Desktop content (original layout) */}
        <div className="hidden md:block">
        <div className="container mx-auto p-4 sm:p-6 space-y-4 sm:space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-center sm:text-left flex-1 space-y-2">
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground">
              Time Block Planner
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base lg:text-lg">
              Organize your day in 7.5-minute precision blocks
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4">
            <div className="flex items-center gap-2 text-xs sm:text-sm text-muted-foreground">
              <User className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="truncate max-w-[150px] sm:max-w-none">{user?.email}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleSignOut}
              className="flex items-center gap-2 text-xs sm:text-sm"
            >
              <LogOut className="w-3 h-3 sm:w-4 sm:h-4" />
              <span className="hidden sm:inline">Sign Out</span>
              <span className="sm:hidden">Out</span>
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          <Card className="bg-gradient-card shadow-soft border-0">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <Target className="w-6 h-6 sm:w-8 sm:h-8 text-primary" />
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Total Blocks</p>
                  <p className="text-xl sm:text-2xl font-bold">{timeBlocks.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-soft border-0">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <Calendar className="w-6 h-6 sm:w-8 sm:h-8 text-success" />
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Scheduled</p>
                  <p className="text-xl sm:text-2xl font-bold">{scheduledBlocks.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-card shadow-soft border-0 sm:col-span-2 lg:col-span-1">
            <CardContent className="p-3 sm:p-4">
              <div className="flex items-center gap-2 sm:gap-3">
                <Clock className="w-6 h-6 sm:w-8 sm:h-8 text-accent" />
                <div>
                  <p className="text-xs sm:text-sm text-muted-foreground">Scheduled Time</p>
                  <p className="text-xl sm:text-2xl font-bold">
                    {scheduledHours > 0 && `${scheduledHours}h `}
                    {scheduledMinutesRemainder > 0 && `${scheduledMinutesRemainder}m`}
                    {totalScheduledMinutes === 0 && '0m'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Form */}
          <div className="lg:col-span-1 order-2 lg:order-1">
            <TimeBlockForm onAddBlock={handleAddBlock} />
          </div>

          {/* Calendar */}
          <div className="lg:col-span-2 order-1 lg:order-2">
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
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Time Block</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{block.name}"? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => handleDeleteBlock(block.id)}
                                  className="bg-destructive hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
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
                                {formatInTimeZone(block.date, 'UTC', 'MMM d')}
                                {block.startTime && ` at ${format(block.startTime, "h:mm a")}`}
                              </Badge>
                            )}
                          </div>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Delete Time Block</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to delete "{block.name}"? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => handleDeleteBlock(block.id)}
                                  className="bg-destructive hover:bg-destructive/90"
                                >
                                  Delete
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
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
        </>
      )}
    </div>
  );
};

export default Index;