"use client";

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { Header } from '@/components/header';
import { StudentsManager } from '@/components/students-manager';
import { TeachersManager } from '@/components/teachers-manager';
import { ResultsManager } from '@/components/results-manager';
import { AiSuggester } from '@/components/ai-suggester';
import { TimetableManager } from '@/components/timetable-manager';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Users, User, BookOpen, BrainCircuit, Loader2, CalendarClock } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setUser(user);
      } else {
        router.push('/login');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [router]);

  const handleSignOut = async () => {
    try {
      await auth.signOut();
      router.push('/login');
    } catch (error) {
      console.error("Failed to sign out:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-16 w-16 animate-spin text-primary" />
      </div>
    );
  }
  
  if (!user) {
    return null; // Or a redirect component, though the effect handles it
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="container mx-auto px-4 py-8">
        <div className="flex justify-between items-center mb-6">
          <Tabs defaultValue="students" className="w-full">
            <div className="flex justify-between items-center mb-6">
              <TabsList className="grid grid-cols-2 md:grid-cols-5 gap-2 bg-secondary/50">
                <TabsTrigger value="students"><Users className="mr-2 h-4 w-4" />Students</TabsTrigger>
                <TabsTrigger value="teachers"><User className="mr-2 h-4 w-4" />Teachers</TabsTrigger>
                <TabsTrigger value="results"><BookOpen className="mr-2 h-4 w-4" />Results</TabsTrigger>
                <TabsTrigger value="timetable"><CalendarClock className="mr-2 h-4 w-4" />Timetable</TabsTrigger>
                <TabsTrigger value="ai-suggester"><BrainCircuit className="mr-2 h-4 w-4" />AI Suggester</TabsTrigger>
              </TabsList>
              <Button onClick={handleSignOut} variant="outline">Sign Out</Button>
            </div>
            <TabsContent value="students">
              <StudentsManager />
            </TabsContent>
            <TabsContent value="teachers">
              <TeachersManager />
            </TabsContent>
            <TabsContent value="results">
              <ResultsManager />
            </TabsContent>
            <TabsContent value="timetable">
              <TimetableManager />
            </TabsContent>
            <TabsContent value="ai-suggester">
              <AiSuggester />
            </TabsContent>
          </Tabs>
        </div>
      </main>
    </div>
  );
}
