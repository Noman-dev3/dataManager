"use client";

import { useState, useRef, ChangeEvent, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, Upload, Download, PlusCircle, XCircle } from 'lucide-react';
import { downloadFile, convertToCSV } from '@/lib/data-utils';
import { useToast } from "@/hooks/use-toast";
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';


interface Teacher {
  id: string;
  name: string;
  email: string;
  contact: string;
  salary: string;
  role: string;
  bio: string;
  experienceYears: string;
  department: string;
  subject: string;
  qualification: string;
  dateJoined: string;
  profileImagePath: string;
}

const initialTeacherState: Teacher = {
    id: '', name: '', email: '', contact: '', salary: '', role: '', bio: '',
    experienceYears: '', department: '', subject: '', qualification: '',
    dateJoined: '', profileImagePath: ''
};

const departmentOptions = ["Science", "Arts", "Commerce", "Physical Education", "Administration"];
const roleOptions = ["Principal", "Vice Principal", "Head of Department", "Teacher", "Assistant Teacher", "Librarian", "Accountant"];


export function TeachersManager() {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [newTeacher, setNewTeacher] = useState<Teacher>(initialTeacherState);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setNewTeacher(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: keyof Teacher) => (value: string) => {
    setNewTeacher(prev => ({ ...prev, [name]: value }));
  };

  const handleAddTeacher = () => {
    if (!newTeacher.id || !newTeacher.name || !newTeacher.role || !newTeacher.subject) {
      toast({
        variant: "destructive",
        title: "Missing Fields",
        description: "Please fill in at least ID, Name, Role, and Subject.",
      });
      return;
    }
    setTeachers(prev => [...prev, newTeacher]);
    setNewTeacher(initialTeacherState);
    toast({
      title: "Teacher Added",
      description: `${newTeacher.name} has been added to the list.`,
    });
  };

  const handleRemoveTeacher = (id: string) => {
    setTeachers(prev => prev.filter(t => t.id !== id));
     toast({
      title: "Teacher Removed",
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const rows = text.split('\n').filter(row => row.trim() !== '');
        if (rows.length < 2) throw new Error("CSV has no data rows.");

        const header = rows[0].split(',').map(h => h.trim().replace(/"/g, ''));
        const teacherKeys = Object.keys(initialTeacherState);
        const isValidHeader = teacherKeys.every(key => header.includes(key));
        if (!isValidHeader) throw new Error("CSV header does not match expected format.");

        const importedTeachers: Teacher[] = rows.slice(1).map(row => {
          const values = row.split(',');
          const teacher = {} as Teacher;
          header.forEach((key, index) => {
            if (teacherKeys.includes(key)) {
              teacher[key as keyof Teacher] = values[index]?.trim().replace(/"/g, '') || '';
            }
          });
          return teacher;
        });
        setTeachers(importedTeachers);
        toast({
            title: "Import Successful",
            description: `${importedTeachers.length} teachers have been imported.`,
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
  const clearAll = () => {
    setTeachers([]);
    toast({ title: "All teacher data cleared." });
  };

  const renderInputField = (header: string) => {
    const key = header as keyof Teacher;
    if (key === 'bio') {
      return (
        <Textarea
          id={`teacher-${header}`}
          name={header}
          value={newTeacher[header as keyof Teacher]}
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
    if (key === 'role') {
        return (
            <Select name={key} value={newTeacher[key]} onValueChange={handleSelectChange(key)}>
                <SelectTrigger id={`teacher-${key}`}><SelectValue placeholder="Select role..." /></SelectTrigger>
                <SelectContent>
                    {roleOptions.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                </SelectContent>
            </Select>
        );
    }
    return (
      <Input
        id={`teacher-${header}`}
        name={header}
        value={newTeacher[header as keyof Teacher]}
        onChange={handleInputChange}
        placeholder={header.replace(/([A-Z])/g, ' $1').trim()}
        type={key === 'dateJoined' ? 'date' : key === 'email' ? 'email' : 'text'}
      />
    );
  };


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Manage Teacher Data</CardTitle>
        <CardDescription>Add, remove, import, and export teacher records for your 'teachers.csv' file.</CardDescription>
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
                            {teacherHeaders.map(header => <TableHead key={header}>{header}</TableHead>)}
                            <TableHead>Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {teachers.length > 0 ? teachers.map((teacher) => (
                        <TableRow key={teacher.id}>
                            {teacherHeaders.map(header => <TableCell key={header} className="max-w-[150px] truncate">{teacher[header as keyof Teacher]}</TableCell>)}
                            <TableCell>
                                <Button variant="ghost" size="icon" onClick={() => handleRemoveTeacher(teacher.id)}>
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                            </TableCell>
                        </TableRow>
                        )) : <TableRow><TableCell colSpan={teacherHeaders.length + 1} className="text-center">No teachers added yet.</TableCell></TableRow>}
                    </TableBody>
                </Table>
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
