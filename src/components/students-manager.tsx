"use client";

import { useState, useRef, ChangeEvent, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, PlusCircle, XCircle, Loader2 } from 'lucide-react';
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { db } from '@/lib/firebase';
import { ref, onValue, set, remove } from 'firebase/database';

interface Student {
  id: string; // Using RollNumber as ID
  Name: string;
  Gender: string;
  Date_Added: string;
  Class: string;
  Section: string;
  Contact: string;
  Address: string;
  Fee_Slip_Path: string;
}

const initialStudentState: Omit<Student, 'id' | 'Date_Added'> = {
    Name: '', 
    Gender: 'Male', 
    Class: '', 
    Section: 'A',
    Contact: '', 
    Address: '', 
    Fee_Slip_Path: ''
};

const classOptions = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const genderOptions = ["Male", "Female", "Other"];
const sectionOptions = ["A", "B", "C", "D"];

export function StudentsManager() {
  const [students, setStudents] = useState<Student[]>([]);
  const [newStudent, setNewStudent] = useState<Omit<Student, 'id' | 'Date_Added'>>(initialStudentState);
  const [rollNumber, setRollNumber] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    const studentsRef = ref(db, 'students');
    const unsubscribe = onValue(studentsRef, (snapshot) => {
      const data = snapshot.val();
      const loadedStudents: Student[] = data ? Object.entries(data).map(([id, value]) => ({ id, ...(value as Omit<Student, 'id'>) })) : [];
      setStudents(loadedStudents);
      setIsLoading(false);
    }, (error) => {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error fetching students', description: error.message });
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setNewStudent(prev => ({ ...prev, [name]: value }));
  };

   const handleSelectChange = (name: keyof Omit<Student, 'id' | 'Date_Added'>) => (value: string) => {
    setNewStudent(prev => ({ ...prev, [name]: value }));
  };

  const handleAddStudent = async () => {
    if (!newStudent.Name || !newStudent.Class || !rollNumber) {
      toast({
        variant: "destructive",
        title: "Missing Fields",
        description: "Please fill in at least Name, Class, and Roll Number.",
      });
      return;
    }
    
    const id = rollNumber;
    const studentRef = ref(db, `students/${id}`);

    const studentToAdd: Omit<Student, 'id'> = {
        ...newStudent,
        Date_Added: new Date().toLocaleString(),
    }

    try {
      await set(studentRef, studentToAdd);
      setNewStudent(initialStudentState);
      setRollNumber('');
      toast({
        title: "Student Added",
        description: `${newStudent.Name} has been added to the database.`,
      });
    } catch (error) {
       toast({
        variant: "destructive",
        title: "Failed to add student",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
      });
    }
  };

  const handleRemoveStudent = async (id: string) => {
    const studentRef = ref(db, `students/${id}`);
    try {
        await remove(studentRef);
        toast({
          title: "Student Removed",
        });
    } catch(error) {
        toast({
            variant: "destructive",
            title: "Failed to remove student",
            description: error instanceof Error ? error.message : "An unknown error occurred.",
        });
    }
  };
  
  const studentHeaders = ['Name', 'Gender', 'Class', 'Section', 'Contact', 'Address', 'Fee_Slip_Path'];

  const clearAll = async () => {
    const studentsRef = ref(db, 'students');
    try {
        await remove(studentsRef);
        toast({ title: "All student data cleared from the database." });
    } catch(error) {
        toast({ variant: 'destructive', title: 'Failed to clear students', description: error instanceof Error ? error.message : "An unknown error occurred." });
    }
  };
  
  const renderInputField = (header: string) => {
    const key = header as keyof typeof initialStudentState;
    if (key === 'Class') {
      return (
        <Select name={key} value={newStudent[key]} onValueChange={handleSelectChange(key)}>
          <SelectTrigger id={`student-${key}`}><SelectValue placeholder="Select class..." /></SelectTrigger>
          <SelectContent>
            {classOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      );
    }
    if (key === 'Gender') {
        return (
            <Select name={key} value={newStudent[key]} onValueChange={handleSelectChange(key)}>
                <SelectTrigger id={`student-${key}`}><SelectValue placeholder="Select gender..." /></SelectTrigger>
                <SelectContent>
                    {genderOptions.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                </SelectContent>
            </Select>
        );
    }
    if (key === 'Section') {
        return (
            <Select name={key} value={newStudent[key]} onValueChange={handleSelectChange(key)}>
                <SelectTrigger id={`student-${key}`}><SelectValue placeholder="Select section..." /></SelectTrigger>
                <SelectContent>
                    {sectionOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
            </Select>
        );
    }
    return (
        <Input
            id={`student-${header}`}
            name={header}
            value={newStudent[key as keyof typeof newStudent]}
            onChange={handleInputChange}
            placeholder={header.replace(/_/g, ' ')}
            type={'text'}
        />
    )
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Manage Student Data</CardTitle>
        <CardDescription>Add, remove, and manage student records directly in the Firebase database.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div>
          <h3 className="text-lg font-semibold mb-4">Add New Student</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
                <Label htmlFor="student-rollNumber">Roll Number</Label>
                <Input id="student-rollNumber" name="rollNumber" value={rollNumber} onChange={(e) => setRollNumber(e.target.value)} placeholder="Roll Number" />
            </div>
            {studentHeaders.map(header => (
              <div key={header} className="space-y-2">
                <Label htmlFor={`student-${header}`}>{header.replace(/_/g, ' ')}</Label>
                {renderInputField(header)}
              </div>
            ))}
          </div>
          <Button onClick={handleAddStudent} className="mt-4">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Student
          </Button>
        </div>

        <div>
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Student List ({students.length})</h3>
                <div className="flex gap-2">
                    <Button variant="destructive" onClick={clearAll}><XCircle className="mr-2 h-4 w-4"/> Clear All</Button>
                </div>
            </div>
            <div className="rounded-md border max-h-[400px] overflow-auto">
                <Table>
                    <TableHeader className="sticky top-0 bg-secondary">
                        <TableRow>
                            <TableHead>RollNumber</TableHead>
                            {studentHeaders.map(header => <TableHead key={header}>{header.replace(/_/g, ' ')}</TableHead>)}
                            <TableHead>Date Added</TableHead>
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {isLoading ? (
                            <TableRow><TableCell colSpan={studentHeaders.length + 3} className="text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
                         ) : students.length > 0 ? students.map((student) => (
                        <TableRow key={student.id}>
                            <TableCell>{student.id}</TableCell>
                            {studentHeaders.map(header => <TableCell key={header}>{student[header as keyof Student]}</TableCell>)}
                            <TableCell>{student.Date_Added}</TableCell>
                            <TableCell>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveStudent(student.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </TableCell>
                        </TableRow>
                        )) : <TableRow><TableCell colSpan={studentHeaders.length + 3} className="text-center">No students found in the database.</TableCell></TableRow>}
                    </TableBody>
                </Table>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
