"use client";

import { useState, useRef, ChangeEvent, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Trash2, Upload, Download, PlusCircle, XCircle } from 'lucide-react';
import { downloadFile } from '@/lib/data-utils';
import { useToast } from "@/hooks/use-toast";
import { Textarea } from './ui/textarea';

interface Result {
  examId: string;
  studentId: string;
  subject: string;
  marksObtained: string;
  maxMarks: string;
}

const initialResultState: Result = {
    examId: '', studentId: '', subject: '', marksObtained: '', maxMarks: ''
};

export function ResultsManager() {
  const [results, setResults] = useState<Result[]>([]);
  const [newResult, setNewResult] = useState<Result>(initialResultState);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewData, setPreviewData] = useState('[]');
  const { toast } = useToast();

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setNewResult(prev => ({ ...prev, [name]: value }));
  };
  
  const updatePreview = (data: Result[]) => {
      setPreviewData(JSON.stringify(data, null, 2));
  }

  const handleAddResult = () => {
    if (!newResult.examId || !newResult.studentId || !newResult.subject) {
      toast({
        variant: "destructive",
        title: "Missing Fields",
        description: "Please fill in at least Exam ID, Student ID, and Subject.",
      });
      return;
    }
    const updatedResults = [...results, newResult];
    setResults(updatedResults);
    setNewResult(initialResultState);
    updatePreview(updatedResults);
    toast({
      title: "Result Added",
      description: `Result for ${newResult.studentId} in ${newResult.subject} has been added.`,
    });
  };

  const handleRemoveResult = (index: number) => {
    const updatedResults = results.filter((_, i) => i !== index);
    setResults(updatedResults);
    updatePreview(updatedResults);
    toast({
      title: "Result Removed",
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const importedResults = JSON.parse(text);
        if (!Array.isArray(importedResults)) {
            throw new Error("JSON is not an array.");
        }
        // Add more validation here if needed
        setResults(importedResults);
        updatePreview(importedResults);
        toast({
            title: "Import Successful",
            description: `${importedResults.length} results have been imported.`,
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
  
  const resultHeaders = useMemo(() => Object.keys(initialResultState), []);
  const triggerImport = () => fileInputRef.current?.click();
  const handleExport = () => {
    if (results.length === 0) {
      toast({ variant: 'destructive', title: "No data to export."});
      return;
    }
    const jsonData = JSON.stringify(results, null, 2);
    downloadFile({ data: jsonData, fileName: 'results.json', fileType: 'application/json' });
  };
  const clearAll = () => {
    setResults([]);
    updatePreview([]);
    toast({ title: "All result data cleared." });
  };


  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>Manage Results Data</CardTitle>
        <CardDescription>Add, remove, import, and export result records for your 'results.json' file.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-8">
         <div>
          <h3 className="text-lg font-semibold mb-4">Add New Result</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {resultHeaders.map(header => (
              <div key={header} className="space-y-2">
                <Label htmlFor={`result-${header}`}>{header.replace(/([A-Z])/g, ' $1').trim()}</Label>
                <Input
                  id={`result-${header}`}
                  name={header}
                  value={newResult[header as keyof Result]}
                  onChange={handleInputChange}
                  placeholder={header.replace(/([A-Z])/g, ' $1').trim()}
                />
              </div>
            ))}
          </div>
          <Button onClick={handleAddResult} className="mt-4">
            <PlusCircle className="mr-2 h-4 w-4" /> Add Result
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold">Result List ({results.length})</h3>
                    <div className="flex gap-2">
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
                                {resultHeaders.map(header => <TableHead key={header}>{header}</TableHead>)}
                                <TableHead>Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {results.length > 0 ? results.map((result, index) => (
                            <TableRow key={index}>
                                {resultHeaders.map(header => <TableCell key={header}>{result[header as keyof Result]}</TableCell>)}
                                <TableCell>
                                    <Button variant="ghost" size="icon" onClick={() => handleRemoveResult(index)}>
                                        <Trash2 className="h-4 w-4 text-destructive" />
                                    </Button>
                                </TableCell>
                            </TableRow>
                            )) : <TableRow><TableCell colSpan={resultHeaders.length + 1} className="text-center">No results added yet.</TableCell></TableRow>}
                        </TableBody>
                    </Table>
                </div>
            </div>
             <div>
                <h3 className="text-lg font-semibold mb-4">JSON Preview</h3>
                <Textarea
                    readOnly
                    value={previewData}
                    className="h-[450px] font-mono text-xs bg-secondary/50"
                    placeholder="JSON output will be shown here..."
                />
            </div>
        </div>
      </CardContent>
    </Card>
  );
}
