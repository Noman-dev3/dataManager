"use client";

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { ref, onValue } from 'firebase/database';
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

interface TimetableEntry {
  period: string;
  subject: string;
  class: string;
}

interface Timetable {
  [day: string]: TimetableEntry[];
}

const daysOfWeek = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const periods = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

export function ViewTimetable({ teacherId }: { teacherId: string }) {
  const [timetable, setTimetable] = useState<Timetable>({});
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    if (!teacherId) return;

    setIsLoading(true);
    const timetableRef = ref(db, `timetables/${teacherId}`);
    const unsubscribe = onValue(timetableRef, (snapshot) => {
      const data = snapshot.val();
      setTimetable(data || {});
      setIsLoading(false);
    }, (error) => {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error fetching timetable', description: error.message });
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [teacherId, toast]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }
  
  if (Object.keys(timetable).length === 0) {
      return <p>No timetable found for this teacher.</p>
  }

  return (
    <Card className="shadow-none border-none">
        <CardContent className="p-0">
            <div className="rounded-md border max-h-[600px] overflow-auto">
                <Table>
                    <TableHeader className="sticky top-0 bg-secondary">
                        <TableRow>
                            <TableHead>Day</TableHead>
                            {periods.map(p => <TableHead key={p}>{p} Period</TableHead>)}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                       {daysOfWeek.map(day => (
                           <TableRow key={day}>
                               <TableHead>{day}</TableHead>
                               {periods.map((_, periodIndex) => {
                                   const entry = timetable[day]?.[periodIndex];
                                   return (
                                       <TableCell key={periodIndex}>
                                          {entry && (entry.subject || entry.class) ? (
                                            <div className="flex flex-col gap-1">
                                                <span className='font-semibold'>{entry.subject}</span>
                                                <span className='text-xs text-muted-foreground'>{entry.class}</span>
                                            </div>
                                          ) : (
                                            <span className="text-muted-foreground/50">-</span>
                                          )}
                                       </TableCell>
                                   )
                               })}
                           </TableRow>
                       ))}
                    </TableBody>
                </Table>
            </div>
      </CardContent>
    </Card>
  );
}
