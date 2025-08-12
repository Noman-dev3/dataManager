"use server";

import { suggestCsvJsonFormat, SuggestCsvJsonFormatOutput } from '@/ai/flows/suggest-csv-json-format';

export async function getAiSuggestion(description: string): Promise<SuggestCsvJsonFormatOutput> {
  if (!description) {
    throw new Error('Description is required.');
  }

  try {
    const result = await suggestCsvJsonFormat({ description });
    return result;
  } catch (error) {
    console.error("AI suggestion failed:", error);
    throw new Error('Failed to communicate with the AI service. Please try again later.');
  }
}
