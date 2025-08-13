"use client";

import { useState, useRef, ChangeEvent, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, PlusCircle, XCircle, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { db } from '@/lib/firebase';
import { ref, onValue, set, remove } from 'firebase/database';

interface Subjects {
  [key: string]: number;
}

interface Result {
  id: string; // Unique ID for list rendering
  student_name: string;
  student_id: string;
  roll_number: string;
  class: string;
  session: string;
  subjects: Subjects;
  total_marks: number;
  max_marks: number;
  percentage: number;
  grade: string;
  date_created: string;
}

// Copied from student-manager, should be in a shared types file
interface Student {
  id: string;
  Name: string;
  Class: string;
  RollNumber: string;
}

const currentYear = new Date().getFullYear();
const sessionOptions = Array.from({ length: 5 }, (_, i) => `${currentYear - i}-${currentYear - i + 1}`);
const classOptions = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];


export function ResultsManager() {
  const [results, setResults] = useState<Result[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);

  const [selectedClass, setSelectedClass] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [session, setSession] = useState(`${new Date().getFullYear()}-${new Date().getFullYear() + 1}`);
  const [maxMarks, setMaxMarks] = useState(100);

  const [subjects, setSubjects] = useState<Subjects>({ Mathematics: 0 });
  const [customSubject, setCustomSubject] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isStudentsLoading, setIsStudentsLoading] = useState(true);
  
  const [previewData, setPreviewData] = useState('[]');
  const { toast } = useToast();

  // Fetch all students
  useEffect(() => {
    const studentsRef = ref(db, 'students');
    const unsubscribe = onValue(studentsRef, (snapshot) => {
      const data = snapshot.val();
      const loadedStudents: Student[] = data ? Object.entries(data).map(([id, value]) => ({ id, ...(value as Omit<Student, 'id'>) })) : [];
      setAllStudents(loadedStudents);
      setIsStudentsLoading(false);
    }, (error) => {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error fetching students', description: error.message });
      setIsStudentsLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  // Fetch all results
  useEffect(() => {
    const resultsRef = ref(db, 'results');
    const unsubscribe = onValue(resultsRef, (snapshot) => {
        const data = snapshot.val();
        const loadedResults: Result[] = data ? Object.entries(data).map(([id, value]) => ({ id, ...(value as Omit<Result, 'id'>)})) : [];
        setResults(loadedResults);
        setIsLoading(false);
    }, (error) => {
        console.error(error);
        toast({ variant: 'destructive', title: 'Error fetching results', description: error.message });
        setIsLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  // Filter students when class changes
  useEffect(() => {
      if (selectedClass) {
          setFilteredStudents(allStudents.filter(s => s.Class === selectedClass));
      } else {
          setFilteredStudents([]);
      }
      setSelectedStudentId(''); // Reset student selection
  }, [selectedClass, allStudents]);
  
  const handleSubjectMarkChange = (subjectName: string, value: string) => {
    const marks = parseInt(value, 10);
    setSubjects(prev => ({...prev, [subjectName]: isNaN(marks) ? 0 : marks }));
  }

  const handleAddCustomSubject = () => {
    if (customSubject && !subjects.hasOwnProperty(customSubject)) {
      setSubjects(prev => ({...prev, [customSubject]: 0}));
      setCustomSubject('');
    } else {
        toast({ variant: 'destructive', title: 'Invalid Subject', description: 'Subject name cannot be empty or already exist.' });
    }
  }

  const handleRemoveSubject = (subjectName: string) => {
    const newSubjects = {...subjects};
    delete newSubjects[subjectName];
    setSubjects(newSubjects);
  }

  const calculateResult = (currentSubjects: Subjects, maxMarksPerSubject: number): Pick<Result, 'total_marks' | 'percentage' | 'grade' | 'max_marks'> => {
      const subjectValues = Object.values(currentSubjects);
      const total_marks = subjectValues.reduce((sum, mark) => sum + mark, 0);
      const max_marks = subjectValues.length * maxMarksPerSubject;
      const percentage = max_marks > 0 ? (total_marks / max_marks) * 100 : 0;
      
      let grade = 'F';
      if (percentage >= 90) grade = 'A+';
      else if (percentage >= 80) grade = 'A';
      else if (percentage >= 70) grade = 'B';
      else if (percentage >= 60) grade = 'C';
      else if (percentage >= 50) grade = 'D';
      else if (percentage >= 40) grade = 'E';

      return { total_marks, max_marks, percentage, grade };
  }

  const handleAddResult = async () => {
    const selectedStudent = allStudents.find(s => s.id === selectedStudentId);

    if (!selectedStudent) {
      toast({
        variant: "destructive",
        title: "Missing Fields",
        description: "Please select a class and a student.",
      });
      return;
    }

    if (Object.keys(subjects).length === 0) {
        toast({ variant: 'destructive', title: 'No subjects', description: 'Please add at least one subject and marks.' });
        return;
    }

    const { total_marks, percentage, grade, max_marks: calculatedMaxMarks } = calculateResult(subjects, Number(maxMarks) || 100);

    const id = `${selectedStudent.id}-${session.split('-')[0]}`;

    const newResult: Omit<Result, 'id'> = {
      student_id: selectedStudent.id,
      student_name: selectedStudent.Name,
      roll_number: selectedStudent.RollNumber,
      class: selectedStudent.Class,
      session: session,
      subjects,
      total_marks,
      max_marks: calculatedMaxMarks,
      percentage,
      grade,
      date_created: new Date().toISOString(),
    };
    
    const resultRef = ref(db, `results/${id}`);
    try {
        await set(resultRef, newResult);
        // Reset form
        setSelectedClass('');
        setSelectedStudentId('');
        setSubjects({ Mathematics: 0 });

        toast({
          title: "Result Added",
          description: `Result for ${newResult.student_name} has been saved to the database.`,
        });
    } catch(error) {
       toast({
        variant: "destructive",
        title: "Failed to add result",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
      });
    }
  };

  const handleRemoveResult = async (id: string) => {
    const resultRef = ref(db, `results/${id}`);
    try {
        await remove(resultRef);
        toast({
          title: "Result Removed",
        });
    } catch (error) {
        toast({
            variant: "destructive",
            title: "Failed to remove result",
            description: error instanceof Error ? error.message : "An unknown error occurred.",
        });
    }
  };

  const updatePreview = (data: Result[]) => {
      const dataToPreview = data.map(({id, ...rest}) => rest); // Exclude ID from preview
      setPreviewData(JSON.stringify(dataToPreview, null, 2));
  }

  useEffect(() => {
    updatePreview(results);
  }, [results])

  const clearAll = async () => {
    const resultsRef = ref(db, 'results');
    try {
        await remove(resultsRef);
        toast({ title: "All result data cleared from the database." });
    } catch (error) {
        toast({ variant: 'destructive', title: 'Failed to clear results.', description: error instanceof Error ? error.message : 'An unknown error occurred.' });
    }
  };


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Manage Results Data</CardTitle>
        <CardDescription>Add, remove, and manage result records directly in the Firebase database.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Create Report Card</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div className="space-y-2">
                  <Label htmlFor="class">Class</Label>
                  <Select name="class" value={selectedClass} onValueChange={setSelectedClass}>
                      <SelectTrigger id="class"><SelectValue placeholder="Select class..." /></SelectTrigger>
                      <SelectContent>
                          {isStudentsLoading ? <SelectItem value="loading" disabled>Loading classes...</SelectItem> 
                          : classOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                  </Select>
              </div>
              <div className="space-y-2">
                  <Label htmlFor="student">Student</Label>
                  <Select name="student" value={selectedStudentId} onValueChange={setSelectedStudentId} disabled={!selectedClass || filteredStudents.length === 0}>
                      <SelectTrigger id="student"><SelectValue placeholder="Select student..." /></SelectTrigger>
                      <SelectContent>
                          {filteredStudents.length > 0 ? 
                            filteredStudents.map(s => <SelectItem key={s.id} value={s.id}>{s.Name} (Roll No: {s.RollNumber})</SelectItem>)
                            : <SelectItem value="none" disabled>No students in this class</SelectItem>
                          }
                      </SelectContent>
                  </Select>
              </div>
              <div className="space-y-2">
                  <Label htmlFor="session">Session</Label>
                   <Select name="session" value={session} onValueChange={setSession}>
                      <SelectTrigger id="session"><SelectValue placeholder="Select session..." /></SelectTrigger>
                      <SelectContent>
                          {sessionOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                  </Select>
              </div>
               <div className="space-y-2">
                  <Label htmlFor="max_marks">Max Marks per Subject</Label>
                  <Input id="max_marks" name="max_marks" type="number" value={maxMarks} onChange={(e) => setMaxMarks(Number(e.target.value))} />
                </div>
            </div>
            
            <h3 className="text-lg font-semibold">Subjects & Marks</h3>
            
            <div className="space-y-4">
              {Object.entries(subjects).map(([subject, marks]) => (
                <div key={subject} className="flex items-center gap-2">
                  <Label htmlFor={`subject-${subject}`} className="flex-1">{subject}</Label>
                  <Input id={`subject-${subject}`} type="number" value={marks} onChange={(e) => handleSubjectMarkChange(subject, e.target.value)} className="w-24" />
                  <Button variant="ghost" size="icon" onClick={() => handleRemoveSubject(subject)}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
            <div className="flex gap-2 pt-2">
              <Input placeholder="Add Custom Subject" value={customSubject} onChange={e => setCustomSubject(e.target.value)} />
              <Button onClick={handleAddCustomSubject}>Add Subject</Button>
            </div>
             <Button onClick={handleAddResult} className="mt-4 w-full">
              <PlusCircle className="mr-2 h-4 w-4" /> Add Final Result
            </Button>
          </div>
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">JSON Preview</h3>
            <Textarea
                readOnly
                value={previewData}
                className="h-[450px] font-mono text-xs bg-secondary/50"
                placeholder="JSON output will be shown here..."
            />
          </div>
        </div>

        <div className="border-t pt-8">
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Compiled Results ({results.length})</h3>
                <div className="flex gap-2 flex-wrap">
                    <Button variant="destructive" onClick={clearAll}><XCircle className="mr-2 h-4 w-4"/> Clear All</Button>
                </div>
            </div>
            <div className="rounded-md border max-h-[400px] overflow-auto">
                <Table>
                    <TableHeader className="sticky top-0 bg-secondary">
                        <TableRow>
                            <TableHead>Student Name</TableHead>
                            <TableHead>Roll No.</TableHead>
                            <TableHead>Class</TableHead>
                            <TableHead>Total Marks</TableHead>
                            <TableHead>Percentage</TableHead>
                            <TableHead>Grade</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow><TableCell colSpan={7} className="text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
                        ) : results.length > 0 ? results.map((result) => (
                        <TableRow key={result.id}>
                            <TableCell>{result.student_name}</TableCell>
                            <TableCell>{result.roll_number}</TableCell>
                            <TableCell>{result.class}</TableCell>
                            <TableCell>{result.total_marks} / {result.max_marks}</TableCell>
                            <TableCell>{result.percentage.toFixed(2)}%</TableCell>
                            <TableCell>{result.grade}</TableCell>
                            <TableCell>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveResult(result.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </TableCell>
                        </TableRow>
                        )) : <TableRow><TableCell colSpan={7} className="text-center">No results found in the database.</TableCell></TableRow>}
                    </TableBody>
                </Table>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}

    