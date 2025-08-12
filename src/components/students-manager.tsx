"use client";

import { useState, useRef, ChangeEvent, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, Upload, Download, PlusCircle, XCircle, Loader2 } from 'lucide-react';
import { downloadFile, convertToCSV } from '@/lib/data-utils';
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { db } from '@/lib/firebase';
import { ref, onValue, set, remove } from 'firebase/database';

interface Student {
  id: string;
  name: string;
  gender: string;
  dateOfBirth: string;
  className: string;
  section: string;
  rollNumber: string;
  parentContact: string;
  address: string;
  photoPath: string;
}

const initialStudentState: Omit<Student, 'id'> = {
    name: '', gender: '', dateOfBirth: '', className: '', section: '',
    rollNumber: '', parentContact: '', address: '', photoPath: ''
};

const classOptions = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];
const genderOptions = ["Male", "Female", "Other"];
const sectionOptions = ["A", "B", "C", "D"];

export function StudentsManager() {
  const [students, setStudents] = useState<Student[]>([]);
  const [newStudent, setNewStudent] = useState<Omit<Student, 'id'>>(initialStudentState);
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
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

   const handleSelectChange = (name: keyof Omit<Student, 'id'>) => (value: string) => {
    setNewStudent(prev => ({ ...prev, [name]: value }));
  };

  const handleAddStudent = async () => {
    if (!newStudent.name || !newStudent.className || !newStudent.rollNumber) {
      toast({
        variant: "destructive",
        title: "Missing Fields",
        description: "Please fill in at least Name, Class Name, and Roll Number.",
      });
      return;
    }
    
    const id = newStudent.rollNumber || `${Date.now()}`; // Use roll number as ID or fallback
    const studentRef = ref(db, `students/${id}`);

    try {
      await set(studentRef, {...newStudent, id});
      setNewStudent(initialStudentState);
      toast({
        title: "Student Added",
        description: `${newStudent.name} has been added to the database.`,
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

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const rows = text.split('\n').filter(row => row.trim() !== '');
        if (rows.length < 2) throw new Error("CSV has no data rows.");
        
        const header = rows[0].split(',').map(h => h.trim().replace(/"/g, ''));
        const studentKeys: (keyof Student)[] = ['id', 'name', 'gender', 'dateOfBirth', 'className', 'section', 'rollNumber', 'parentContact', 'address', 'photoPath'];
        const isValidHeader = header.every(key => studentKeys.includes(key as keyof Student));
        if (!isValidHeader) throw new Error("CSV header does not match expected format.");

        const importedStudents: Student[] = rows.slice(1).map(row => {
          const values = row.split(',');
          const student = {} as Student;
          header.forEach((key, index) => {
            if (studentKeys.includes(key as keyof Student)) {
              student[key as keyof Student] = values[index]?.trim().replace(/"/g, '') || '';
            }
          });
          return student;
        });
        
        for (const student of importedStudents) {
          const studentRef = ref(db, `students/${student.id}`);
          await set(studentRef, student);
        }

        toast({
            title: "Import Successful",
            description: `${importedStudents.length} students have been imported and saved to the database.`,
        });
      } catch (error) {
        toast({
            variant: "destructive",
            title: "Import Failed",
            description: error instanceof Error ? error.message : "An unknown error occurred during import.",
        });
      }
    };
    reader.readAsText(file);
    if(fileInputRef.current) fileInputRef.current.value = "";
  };
  
  const studentHeaders = useMemo(() => Object.keys(initialStudentState), []);

  const triggerImport = () => fileInputRef.current?.click();
  const handleExport = () => {
    if (students.length === 0) {
      toast({ variant: 'destructive', title: "No data to export."});
      return;
    }
    const csvData = convertToCSV(students.map(({id, ...rest}) => rest)); // Export without DB id
    downloadFile({ data: csvData, fileName: 'students.csv', fileType: 'text/csv' });
  };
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
    const key = header as keyof Omit<Student, 'id'>;
    const studentKey = header as keyof Student;
    if (key === 'className') {
      return (
        <Select name={key} value={newStudent[key]} onValueChange={handleSelectChange(key)}>
          <SelectTrigger id={`student-${key}`}><SelectValue placeholder="Select class..." /></SelectTrigger>
          <SelectContent>
            {classOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      );
    }
    if (key === 'gender') {
        return (
            <Select name={key} value={newStudent[key]} onValueChange={handleSelectChange(key)}>
                <SelectTrigger id={`student-${key}`}><SelectValue placeholder="Select gender..." /></SelectTrigger>
                <SelectContent>
                    {genderOptions.map(g => <SelectItem key={g} value={g}>{g}</SelectItem>)}
                </SelectContent>
            </Select>
        );
    }
    if (key === 'section') {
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
            value={newStudent[studentKey as keyof Omit<Student, 'id'>]}
            onChange={handleInputChange}
            placeholder={header.replace(/([A-Z])/g, ' $1').trim()}
            type={header === 'dateOfBirth' ? 'date' : 'text'}
        />
    )
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Manage Student Data</CardTitle>
        <CardDescription>Add, remove, import, and export student records for your 'students.csv' file. Data is synced with Firebase.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div>
          <h3 className="text-lg font-semibold mb-4">Add New Student</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {studentHeaders.map(header => (
              <div key={header} className="space-y-2">
                <Label htmlFor={`student-${header}`}>{header.replace(/([A-Z])/g, ' $1').trim()}</Label>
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
                    <Button variant="outline" onClick={triggerImport}><Upload className="mr-2 h-4 w-4"/> Import CSV</Button>
                    <Button onClick={handleExport}><Download className="mr-2 h-4 w-4"/> Export CSV</Button>
                    <Button variant="destructive" onClick={clearAll}><XCircle className="mr-2 h-4 w-4"/> Clear All</Button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".csv" className="hidden" />
                </div>
            </div>
            <div className="rounded-md border max-h-[400px] overflow-auto">
                <Table>
                    <TableHeader className="sticky top-0 bg-secondary">
                        <TableRow>
                            {['id', ...studentHeaders].map(header => <TableHead key={header}>{header}</TableHead>)}
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                         {isLoading ? (
                            <TableRow><TableCell colSpan={studentHeaders.length + 2} className="text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
                         ) : students.length > 0 ? students.map((student) => (
                        <TableRow key={student.id}>
                            {['id', ...studentHeaders].map(header => <TableCell key={header}>{student[header as keyof Student]}</TableCell>)}
                            <TableCell>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveStudent(student.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </TableCell>
                        </TableRow>
                        )) : <TableRow><TableCell colSpan={studentHeaders.length + 2} className="text-center">No students found in the database.</TableCell></TableRow>}
                    </TableBody>
                </Table>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
