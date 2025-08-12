"use client";

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getAiSuggestion } from '@/app/actions';
import { Loader2, Wand2 } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from './ui/alert';
import { useToast } from '@/hooks/use-toast';

export function AiSuggester() {
  const [description, setDescription] = useState('');
  const [suggestion, setSuggestion] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setError('Please enter a data description.');
      return;
    }
    setError('');
    setIsLoading(true);
    setSuggestion('');
    try {
      const result = await getAiSuggestion(description);
      setSuggestion(result.suggestedFormat);
      toast({
        title: "Suggestion Ready!",
        description: "The AI has generated a format suggestion for you."
      })
    } catch (err) {
      setError('Failed to get suggestion. Please try again later.');
       toast({
        variant: "destructive",
        title: "AI Suggestion Failed",
        description: err instanceof Error ? err.message : "An unknown error occurred.",
      });
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleCopy = () => {
    navigator.clipboard.writeText(suggestion);
    toast({ title: "Copied to clipboard!"})
  }

  return (
    <Card className="shadow-lg">
      <CardHeader>
        <CardTitle>AI-Assisted Data Formatter</CardTitle>
        <CardDescription>
          Describe the data you need to store, and our AI will suggest an optimal column structure for your CSV or JSON files.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="data-description">Data Description</Label>
            <Textarea
              id="data-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g., 'A list of library books with title, author, ISBN, publication year, and genre.'"
              className="min-h-[120px]"
              disabled={isLoading}
            />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={isLoading} style={{ backgroundColor: 'hsl(var(--accent))', color: 'hsl(var(--accent-foreground))' }}>
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="mr-2 h-4 w-4" />
            )}
            Generate Suggestion
          </Button>
        </form>

        {suggestion && (
          <div className="mt-8">
            <Alert>
              <Wand2 className="h-4 w-4" />
              <AlertTitle>Suggested Format</AlertTitle>
              <AlertDescription className="mt-2">
                <Textarea
                  readOnly
                  value={suggestion}
                  className="min-h-[150px] font-mono text-sm bg-background mt-2"
                />
                 <Button onClick={handleCopy} size="sm" className="mt-2">Copy Format</Button>
              </AlertDescription>
            </Alert>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
