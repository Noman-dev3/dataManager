"use client";

import { useState, useRef, ChangeEvent, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, Upload, Download, PlusCircle, XCircle, Loader2 } from 'lucide-react';
import { downloadFile } from '@/lib/data-utils';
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

const currentYear = new Date().getFullYear();
const sessionOptions = Array.from({ length: 5 }, (_, i) => `${currentYear - i}-${currentYear - i + 1}`);
const classOptions = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th", "10th", "11th", "12th"];


const initialStudentInfo = {
  student_name: '',
  roll_number: '',
  class: '',
  session: `${new Date().getFullYear()}-${new Date().getFullYear() + 1}`,
  max_marks: 100,
};


export function ResultsManager() {
  const [results, setResults] = useState<Result[]>([]);
  const [studentInfo, setStudentInfo] = useState(initialStudentInfo);
  const [subjects, setSubjects] = useState<Subjects>({ Mathematics: 0 });
  const [customSubject, setCustomSubject] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewData, setPreviewData] = useState('[]');
  const { toast } = useToast();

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

  const handleStudentInfoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setStudentInfo(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: 'class' | 'session') => (value: string) => {
    setStudentInfo(prev => ({ ...prev, [name]: value }));
  };
  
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

  const calculateResult = (currentSubjects: Subjects, maxMarksPerSubject: number): Pick<Result, 'total_marks' | 'percentage' | 'grade'> => {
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

      return { total_marks, percentage, grade };
  }

  const handleAddResult = async () => {
    if (!studentInfo.student_name || !studentInfo.roll_number || !studentInfo.class) {
      toast({
        variant: "destructive",
        title: "Missing Fields",
        description: "Please fill in student name, roll number, and class.",
      });
      return;
    }

    if (Object.keys(subjects).length === 0) {
        toast({ variant: 'destructive', title: 'No subjects', description: 'Please add at least one subject and marks.' });
        return;
    }

    const { total_marks, percentage, grade } = calculateResult(subjects, Number(studentInfo.max_marks) || 100);

    const id = `${studentInfo.roll_number}-${studentInfo.session.split('-')[0]}`;

    const newResult: Omit<Result, 'id'> = {
      ...studentInfo,
      subjects,
      max_marks: Object.keys(subjects).length * (Number(studentInfo.max_marks) || 100),
      percentage,
      grade,
      date_created: new Date().toISOString(),
    };
    
    const resultRef = ref(db, `results/${id}`);
    try {
        await set(resultRef, newResult);
        // Reset form
        setStudentInfo(initialStudentInfo);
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

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const importedData = JSON.parse(text);
        if (!Array.isArray(importedData)) {
            throw new Error("JSON is not an array.");
        }
        
        const importedResults: Omit<Result, 'id'>[] = importedData.map((item: any) => ({
            ...item
        }));

        for(const result of importedResults) {
            const id = `${result.roll_number}-${result.session.split('-')[0]}`;
            const resultRef = ref(db, `results/${id}`);
            await set(resultRef, result);
        }
        
        toast({
            title: "Import Successful",
            description: `${importedResults.length} results have been imported and saved to the database.`,
        });
      } catch (error) {
        toast({
            variant: "destructive",
            title: "Import Failed",
            description: error instanceof Error ? error.message : "Invalid JSON format.",
        });
      }
    };
    reader.readAsText(file);
    if(fileInputRef.current) fileInputRef.current.value = "";
  };
  
  const triggerImport = () => fileInputRef.current?.click();
  const handleExport = () => {
    if (results.length === 0) {
      toast({ variant: 'destructive', title: "No data to export."});
      return;
    }
    const dataToExport = results.map(({id, ...rest}) => rest); // Exclude ID from export
    const jsonData = JSON.stringify(dataToExport, null, 2);
    downloadFile({ data: jsonData, fileName: 'results.json', fileType: 'application/json' });
  };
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
        <CardDescription>Add, remove, import, and export result records for your 'results.json' file. Data is synced with Firebase.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Student Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                  <Label htmlFor="student_name">Student Name</Label>
                  <Input id="student_name" name="student_name" value={studentInfo.student_name} onChange={handleStudentInfoChange} />
              </div>
              <div className="space-y-2">
                  <Label htmlFor="roll_number">Roll Number</Label>
                  <Input id="roll_number" name="roll_number" value={studentInfo.roll_number} onChange={handleStudentInfoChange} />
              </div>
              <div className="space-y-2">
                  <Label htmlFor="class">Class</Label>
                  <Select name="class" value={studentInfo.class} onValueChange={handleSelectChange('class')}>
                      <SelectTrigger id="class"><SelectValue placeholder="Select class..." /></SelectTrigger>
                      <SelectContent>
                          {classOptions.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                      </SelectContent>
                  </Select>
              </div>
              <div className="space-y-2">
                  <Label htmlFor="session">Session</Label>
                   <Select name="session" value={studentInfo.session} onValueChange={handleSelectChange('session')}>
                      <SelectTrigger id="session"><SelectValue placeholder="Select session..." /></SelectTrigger>
                      <SelectContent>
                          {sessionOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                  </Select>
              </div>
            </div>
            
            <h3 className="text-lg font-semibold">Subjects & Marks</h3>
            <div className="space-y-2">
              <Label htmlFor="max_marks">Max Marks per Subject</Label>
              <Input id="max_marks" name="max_marks" type="number" value={studentInfo.max_marks} onChange={handleStudentInfoChange} />
            </div>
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
                    <Button variant="outline" onClick={triggerImport}><Upload className="mr-2 h-4 w-4"/> Import JSON</Button>
                    <Button onClick={handleExport}><Download className="mr-2 h-4 w-4"/> Export JSON</Button>
                    <Button variant="destructive" onClick={clearAll}><XCircle className="mr-2 h-4 w-4"/> Clear All</Button>
                    <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json" className="hidden" />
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
