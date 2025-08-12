// This file is machine-generated - edit at your own risk.

'use server';

/**
 * @fileOverview An AI tool to suggest optimal column structure for CSV and JSON files.
 *
 * - suggestCsvJsonFormat - A function that suggests an optimal format for CSV and JSON files.
 * - SuggestCsvJsonFormatInput - The input type for the suggestCsvJsonFormat function.
 * - SuggestCsvJsonFormatOutput - The return type for the suggestCsvJsonFormat function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const SuggestCsvJsonFormatInputSchema = z.object({
  description: z
    .string()
    .describe(
      'A description of the data that the CSV or JSON file will contain.'
    ),
});
export type SuggestCsvJsonFormatInput = z.infer<
  typeof SuggestCsvJsonFormatInputSchema
>;

const SuggestCsvJsonFormatOutputSchema = z.object({
  suggestedFormat: z
    .string()
    .describe(
      'The suggested optimal column structure for the CSV or JSON file.'
    ),
});
export type SuggestCsvJsonFormatOutput = z.infer<
  typeof SuggestCsvJsonFormatOutputSchema
>;

export async function suggestCsvJsonFormat(
  input: SuggestCsvJsonFormatInput
): Promise<SuggestCsvJsonFormatOutput> {
  return suggestCsvJsonFormatFlow(input);
}

const prompt = ai.definePrompt({
  name: 'suggestCsvJsonFormatPrompt',
  input: {schema: SuggestCsvJsonFormatInputSchema},
  output: {schema: SuggestCsvJsonFormatOutputSchema},
  prompt: `You are an expert data format designer.

You will be given a description of the data that needs to be stored in a CSV or JSON file.

Based on this description, you will suggest an optimal column structure for the CSV or JSON file.

Description: {{{description}}}

Suggest format:`,
});

const suggestCsvJsonFormatFlow = ai.defineFlow(
  {
    name: 'suggestCsvJsonFormatFlow',
    inputSchema: SuggestCsvJsonFormatInputSchema,
    outputSchema: SuggestCsvJsonFormatOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
