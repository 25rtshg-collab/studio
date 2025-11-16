'use server';

/**
 * @fileOverview This file defines a Genkit flow for handling dues and advance inquiries for members.
 *
 * - `getDueAdvanceInquiry`: A function that processes user inquiries about dues or advances.
 * - `DueAdvanceInquiryInput`: The input type for the `getDueAdvanceInquiry` function.
 * - `DueAdvanceInquiryOutput`: The output type for the `getDueAdvanceInquiry` function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const DueAdvanceInquiryInputSchema = z.object({
  query: z.string().describe('The user query about dues or advances for a member.'),
});
export type DueAdvanceInquiryInput = z.infer<typeof DueAdvanceInquiryInputSchema>;

const DueAdvanceInquiryOutputSchema = z.object({
  response: z.string().describe('The bot response to the user query, containing the requested dues or advance information.'),
});
export type DueAdvanceInquiryOutput = z.infer<typeof DueAdvanceInquiryOutputSchema>;

async function getMemberDueOrAdvance(memberName: string): Promise<{ due: number; advance: number }> {
  // TODO: Replace this with actual database call to get the due and advance amounts for the member
  // This is a placeholder implementation
  console.log("getMemberDueOrAdvance called with memberName: " + memberName);
  return {
    due: Math.floor(Math.random() * 1000), // Example: random due amount
    advance: Math.floor(Math.random() * 500), // Example: random advance amount
  };
}

const getDueAdvanceInquiryTool = ai.defineTool({
  name: 'getDueAdvanceInquiryTool',
  description: 'Retrieves the due and advance amounts for a specified member.',
  inputSchema: z.object({
    memberName: z.string().describe('The name of the member to retrieve due and advance information for.'),
  }),
  outputSchema: z.object({
    due: z.number().describe('The due amount for the member.'),
    advance: z.number().describe('The advance amount for the member.'),
  }),
}, async (input) => {
  return await getMemberDueOrAdvance(input.memberName);
});

const DueAdvanceInquiryPrompt = ai.definePrompt({
  name: 'DueAdvanceInquiryPrompt',
  tools: [getDueAdvanceInquiryTool],
  input: {schema: DueAdvanceInquiryInputSchema},
  output: {schema: DueAdvanceInquiryOutputSchema},
  prompt: `You are a helpful bot that answers questions about member dues and advances. Use the getDueAdvanceInquiryTool tool if the user asks about the due or advance amount of a specific member. Be concise in your response.\n\nUser Query: {{{query}}}`,
});

const dueAdvanceInquiryFlow = ai.defineFlow({
    name: 'dueAdvanceInquiryFlow',
    inputSchema: DueAdvanceInquiryInputSchema,
    outputSchema: DueAdvanceInquiryOutputSchema,
  },
  async input => {
    const {output} = await DueAdvanceInquiryPrompt(input);
    return output!;
  }
);

export async function getDueAdvanceInquiry(input: DueAdvanceInquiryInput): Promise<DueAdvanceInquiryOutput> {
  return dueAdvanceInquiryFlow(input);
}
