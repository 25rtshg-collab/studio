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
import { getFirestore } from 'firebase-admin/firestore';
import { initializeApp, getApps, App } from 'firebase-admin/app';

let app: App;
if (!getApps().length) {
    app = initializeApp();
} else {
    app = getApps()[0];
}

const db = getFirestore(app);

const DueAdvanceInquiryInputSchema = z.object({
  query: z.string().describe('The user query about dues or advances for a member.'),
});
export type DueAdvanceInquiryInput = z.infer<typeof DueAdvanceInquiryInputSchema>;

const DueAdvanceInquiryOutputSchema = z.object({
  response: z.string().describe('The bot response to the user query, containing the requested dues or advance information.'),
});
export type DueAdvanceInquiryOutput = z.infer<typeof DueAdvanceInquiryOutputSchema>;

const MemberBalanceSchema = z.object({
    name: z.string(),
    balance: z.number(),
});

type MemberBalance = z.infer<typeof MemberBalanceSchema>;


async function getFullStatus(): Promise<MemberBalance[]> {
    const usersSnapshot = await db.collection('users').get();
    const balances: MemberBalance[] = [];

    for (const userDoc of usersSnapshot.docs) {
        const userData = userDoc.data();
        if (userData.name) {
            const balanceDoc = await db.collection('users').doc(userDoc.id).collection('accountBalances').doc('balance').get();
            const balance = balanceDoc.exists ? balanceDoc.data()?.balance || 0 : 0;
            balances.push({ name: userData.name, balance });
        }
    }
    return balances;
}

const getFullStatusTool = ai.defineTool({
  name: 'getFullStatusTool',
  description: 'Retrieves the current due and advance status for all members.',
  inputSchema: z.object({}),
  outputSchema: z.array(MemberBalanceSchema),
}, async () => {
  return await getFullStatus();
});

const DueAdvanceInquiryPrompt = ai.definePrompt({
  name: 'DueAdvanceInquiryPrompt',
  tools: [getFullStatusTool],
  input: {schema: DueAdvanceInquiryInputSchema},
  output: {schema: DueAdvanceInquiryOutputSchema},
  prompt: `You are a helpful bot named Jia that answers questions about member dues and advances.
  
  If the user asks for the "current status" or a summary of all dues and advances, use the getFullStatusTool.
  Based on the tool's output, generate a response summarizing the status for all members.
  - A positive balance means the member has an advance.
  - A negative balance means the member has a due amount.
  - A zero balance means the member is settled.

  Format the response clearly. List members with dues, then members with advances, and finally settled members.
  
  Example response format:

  **Current Status:**

  **Dues:**
  - Member A: Rs 500
  
  **Advances:**
  - Member B: Rs 200

  **Settled:**
  - Member C

  If the user asks a general question not related to status, respond that you can only provide financial status.

  User Query: {{{query}}}`,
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
