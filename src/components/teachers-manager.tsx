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
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { db } from '@/lib/firebase';
import { ref, onValue, set, remove } from 'firebase/database';


interface Teacher {
  id: string;
  name: string;
  contact: string;
  bio: string;
  experience: string;
  department: string;
  dateJoined: string;
  imageUrl: string;
}

const initialTeacherState: Omit<Teacher, 'id'> = {
    name: '',
    contact: '',
    bio: '',
    experience: '',
    department: '',
    dateJoined: '',
    imageUrl: ''
};

const departmentOptions = ["Science", "Arts", "Commerce", "Physical Education", "Administration", "English"];

export function TeachersManager() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [newTeacher, setNewTeacher] = useState<Omit<Teacher, 'id'>>(initialTeacherState);
  const [isLoading, setIsLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    const teachersRef = ref(db, 'teachers');
    const unsubscribe = onValue(teachersRef, (snapshot) => {
      const data = snapshot.val();
      const loadedTeachers: Teacher[] = data ? Object.entries(data).map(([id, value]) => ({ id, ...(value as Omit<Teacher, 'id'>) })) : [];
      setTeachers(loadedTeachers);
      setIsLoading(false);
    }, (error) => {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error fetching teachers', description: error.message });
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewTeacher(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: keyof Omit<Teacher, 'id'>) => (value: string) => {
    setNewTeacher(prev => ({ ...prev, [name]: value }));
  };

  const handleAddTeacher = async () => {
    if (!newTeacher.name || !newTeacher.department) {
      toast({
        variant: "destructive",
        title: "Missing Fields",
        description: "Please fill in at least Name and Department.",
      });
      return;
    }

    const id = `${Date.now()}`;
    const teacherRef = ref(db, `teachers/${id}`);

    try {
      await set(teacherRef, newTeacher);
      setNewTeacher(initialTeacherState);
      toast({
        title: "Teacher Added",
        description: `${newTeacher.name} has been added to the database.`,
      });
    } catch(error) {
       toast({
        variant: "destructive",
        title: "Failed to add teacher",
        description: error instanceof Error ? error.message : "An unknown error occurred.",
      });
    }
  };

  const handleRemoveTeacher = async (id: string) => {
    const teacherRef = ref(db, `teachers/${id}`);
    try {
        await remove(teacherRef);
        toast({
          title: "Teacher Removed",
        });
    } catch(error) {
        toast({
            variant: "destructive",
            title: "Failed to remove teacher",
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
        const teacherKeys: (keyof Teacher)[] = ['id', 'name', 'contact', 'bio', 'experience', 'department', 'dateJoined', 'imageUrl'];
        const isValidHeader = header.every(key => teacherKeys.includes(key as keyof Teacher));
        if (!isValidHeader) throw new Error("CSV header does not match expected format.");

        const importedTeachers: Teacher[] = rows.slice(1).map(row => {
          const values = row.split(',');
          const teacher = {} as Teacher;
          header.forEach((key, index) => {
            if (teacherKeys.includes(key as keyof Teacher)) {
              teacher[key as keyof Teacher] = values[index]?.trim().replace(/"/g, '') || '';
            }
          });
          return teacher;
        });
        
        for (const teacher of importedTeachers) {
            const id = teacher.id || `${Date.now()}`;
            const teacherRef = ref(db, `teachers/${id}`);
            await set(teacherRef, teacher);
        }
        
        toast({
            title: "Import Successful",
            description: `${importedTeachers.length} teachers have been imported and saved to the database.`,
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
  
  const teacherHeaders = useMemo(() => Object.keys(initialTeacherState), []);
  const triggerImport = () => fileInputRef.current?.click();
  const handleExport = () => {
    if (teachers.length === 0) {
      toast({ variant: 'destructive', title: "No data to export."});
      return;
    }
    const csvData = convertToCSV(teachers);
    downloadFile({ data: csvData, fileName: 'teachers.csv', fileType: 'text/csv' });
  };
  const clearAll = async () => {
    const teachersRef = ref(db, 'teachers');
    try {
        await remove(teachersRef);
        toast({ title: "All teacher data cleared from the database." });
    } catch (error) {
       toast({ variant: 'destructive', title: 'Failed to clear teachers.', description: error instanceof Error ? error.message : 'An unknown error occurred.' });
    }
  };

  const renderInputField = (header: string) => {
    const key = header as keyof Omit<Teacher, 'id'>;
    if (key === 'bio') {
      return (
        <Textarea
          id={`teacher-${header}`}
          name={header}
          value={newTeacher[key]}
          onChange={handleInputChange}
          placeholder={header.replace(/([A-Z])/g, ' $1').trim()}
          className="h-10"
        />
      );
    }
    if (key === 'department') {
        return (
            <Select name={key} value={newTeacher[key]} onValueChange={handleSelectChange(key)}>
                <SelectTrigger id={`teacher-${key}`}><SelectValue placeholder="Select department..." /></SelectTrigger>
                <SelectContent>
                    {departmentOptions.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
            </Select>
        );
    }
    return (
      <Input
        id={`teacher-${header}`}
        name={header}
        value={newTeacher[key]}
        onChange={handleInputChange}
        placeholder={header.replace(/([A-Z])/g, ' $1').trim()}
        type={key === 'dateJoined' ? 'date' : 'text'}
      />
    );
  };


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Manage Teacher Data</CardTitle>
        <CardDescription>Add, remove, import, and export teacher records for your 'teachers.csv' file. Data is synced with Firebase.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
         <div>
          <h3 className="text-lg font-semibold mb-4">Add New Teacher</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {teacherHeaders.map(header => (
              <div key={header} className="space-y-2">
                <Label htmlFor={`teacher-${header}`}>{header.replace(/([A-Z])/g, ' $1').trim()}</Label>
                {renderInputField(header)}
              </div>
            ))}
          </div>
          <Button onClick={handleAddTeacher} className="mt-4">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Teacher
          </Button>
        </div>

        <div>
            <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Teacher List ({teachers.length})</h3>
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
                            {['id',...teacherHeaders].map(header => <TableHead key={header}>{header.replace(/([A-Z])/g, ' $1').trim()}</TableHead>)}
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {isLoading ? (
                            <TableRow><TableCell colSpan={teacherHeaders.length + 2} className="text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
                        ) : teachers.length > 0 ? teachers.map((teacher) => (
                        <TableRow key={teacher.id}>
                            <TableCell className="max-w-[100px] truncate" title={teacher.id}>{teacher.id}</TableCell>
                            <TableCell>{teacher.name}</TableCell>
                            <TableCell>{teacher.contact}</TableCell>
                            <TableCell className="max-w-[150px] truncate" title={teacher.bio}>{teacher.bio}</TableCell>
                            <TableCell>{teacher.experience}</TableCell>
                            <TableCell>{teacher.department}</TableCell>
                            <TableCell>{teacher.dateJoined}</TableCell>
                            <TableCell className="max-w-[150px] truncate" title={teacher.imageUrl}>{teacher.imageUrl}</TableCell>
                            <TableCell>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveTeacher(teacher.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </TableCell>
                        </TableRow>
                        )) : <TableRow><TableCell colSpan={teacherHeaders.length + 2} className="text-center">No teachers found in the database.</TableCell></TableRow>}
                    </TableBody>
                </Table>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
