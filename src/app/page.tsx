import { Header } from '@/components/header';
import { StudentsManager } from '@/components/students-manager';
import { TeachersManager } from '@/components/teachers-manager';
import { ResultsManager } from '@/components/results-manager';
import { AiSuggester } from '@/components/ai-suggester';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, User, BookOpen, BrainCircuit } from 'lucide-react';

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <Tabs defaultValue="students" className="w-full">
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-4 gap-2 mb-6 bg-secondary/50">
            <TabsTrigger value="students"><Users className="mr-2 h-4 w-4" />Students</TabsTrigger>
            <TabsTrigger value="teachers"><User className="mr-2 h-4 w-4" />Teachers</TabsTrigger>
            <TabsTrigger value="results"><BookOpen className="mr-2 h-4 w-4" />Results</TabsTrigger>
            <TabsTrigger value="ai-suggester"><BrainCircuit className="mr-2 h-4 w-4" />AI Suggester</TabsTrigger>
          </TabsList>
          <TabsContent value="students">
            <StudentsManager />
          </TabsContent>
          <TabsContent value="teachers">
            <TeachersManager />
          </TabsContent>
          <TabsContent value="results">
            <ResultsManager />
          </TabsContent>
          <TabsContent value="ai-suggester">
            <AiSuggester />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
