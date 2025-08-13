"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PlusCircle, Save, Loader2, Trash2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { db } from '@/lib/firebase';
import { ref, onValue, set, remove } from 'firebase/database';

interface Teacher {
  id: string;
  name: string;
}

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

export function TimetableManager() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [selectedTeacherId, setSelectedTeacherId] = useState('');
  const [timetable, setTimetable] = useState<Timetable>({});
  const [isLoading, setIsLoading] = useState(true);
  const [isTeachersLoading, setIsTeachersLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const teachersRef = ref(db, 'teachers');
    const unsubscribe = onValue(teachersRef, (snapshot) => {
      const data = snapshot.val();
      const loadedTeachers: Teacher[] = data ? Object.entries(data).map(([id, value]) => ({ id, ...(value as Omit<Teacher, 'id'>) })) : [];
      setTeachers(loadedTeachers);
      setIsTeachersLoading(false);
    }, (error) => {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error fetching teachers', description: error.message });
      setIsTeachersLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);
  
  useEffect(() => {
    if (!selectedTeacherId) {
        setTimetable({});
        setIsLoading(false);
        return;
    };
    
    setIsLoading(true);
    const timetableRef = ref(db, `timetables/${selectedTeacherId}`);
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
  }, [selectedTeacherId, toast]);

  const handleTimetableChange = (day: string, periodIndex: number, field: 'subject' | 'class', value: string) => {
    setTimetable(prev => {
      const newTimetable = { ...prev };
      if (!newTimetable[day]) {
        newTimetable[day] = [];
      }
      // Ensure the array is long enough
      while (newTimetable[day].length <= periodIndex) {
          newTimetable[day].push({ period: periods[newTimetable[day].length], subject: '', class: ''});
      }
      newTimetable[day][periodIndex] = {
        ...newTimetable[day][periodIndex],
        [field]: value,
        period: periods[periodIndex]
      };
      return newTimetable;
    });
  };
  
  const handleSaveTimetable = async () => {
    if (!selectedTeacherId) {
      toast({ variant: 'destructive', title: 'No teacher selected' });
      return;
    }
    const timetableRef = ref(db, `timetables/${selectedTeacherId}`);
    try {
      await set(timetableRef, timetable);
      toast({ title: 'Timetable saved successfully!' });
    } catch (error) {
      toast({ variant: 'destructive', title: 'Failed to save timetable', description: error instanceof Error ? error.message : "An unknown error occurred." });
    }
  };
  
  const handleRemoveTimetable = async (day: string, periodIndex: number) => {
    const newTimetable = { ...timetable };
    if (newTimetable[day] && newTimetable[day][periodIndex]) {
       newTimetable[day][periodIndex] = { period: periods[periodIndex], subject: '', class: '' };
       setTimetable(newTimetable);
    }
  }


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Manage Teacher Timetables</CardTitle>
        <CardDescription>Create, update, and manage timetables for teachers.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="space-y-4">
            <Label htmlFor="teacher-select">Select Teacher</Label>
            <div className="flex gap-4">
                <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId} name="teacher-select">
                    <SelectTrigger id="teacher-select" className="w-[300px]">
                        <SelectValue placeholder="Select a teacher..." />
                    </SelectTrigger>
                    <SelectContent>
                        {isTeachersLoading ? (
                            <SelectItem value="loading" disabled>Loading teachers...</SelectItem>
                        ) : (
                            teachers.map(teacher => <SelectItem key={teacher.id} value={teacher.id}>{teacher.name}</SelectItem>)
                        )}
                    </SelectContent>
                </Select>
                 <Button onClick={handleSaveTimetable} disabled={!selectedTeacherId || isLoading}>
                    <Save className="mr-2 h-4 w-4" /> Save Timetable
                </Button>
            </div>
        </div>

        {selectedTeacherId && (
            isLoading ? (
                <div className="flex justify-center items-center h-64">
                    <Loader2 className="h-16 w-16 animate-spin text-primary" />
                </div>
            ) : (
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
                                   const entry = timetable[day]?.[periodIndex] || { subject: '', class: ''};
                                   return (
                                       <TableCell key={periodIndex}>
                                           <div className="flex flex-col gap-2">
                                               <Input 
                                                   placeholder="Subject" 
                                                   value={entry.subject} 
                                                   onChange={(e) => handleTimetableChange(day, periodIndex, 'subject', e.target.value)}
                                                />
                                               <Input 
                                                   placeholder="Class" 
                                                   value={entry.class} 
                                                   onChange={(e) => handleTimetableChange(day, periodIndex, 'class', e.target.value)}
                                               />
                                               <Button variant="ghost" size="icon" className="self-end" onClick={() => handleRemoveTimetable(day, periodIndex)}>
                                                  <Trash2 className="h-4 w-4 text-destructive" />
                                               </Button>
                                           </div>
                                       </TableCell>
                                   )
                               })}
                           </TableRow>
                       ))}
                    </TableBody>
                </Table>
            </div>
            )
        )}
      </CardContent>
    </Card>
  );
}
