'use server';

/**
 * @fileOverview A flow for automatically confirming payment messages in a group chat.
 *
 * - automatedPaymentConfirmation - A function that processes payment confirmation messages and returns a confirmation response.
 * - AutomatedPaymentConfirmationInput - The input type for the automatedPaymentConfirmation function.
 * - AutomatedPaymentConfirmationOutput - The return type for the automatedPaymentConfirmation function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AutomatedPaymentConfirmationInputSchema = z.object({
  message: z.string().describe('The message content from the group chat.'),
});
export type AutomatedPaymentConfirmationInput = z.infer<
  typeof AutomatedPaymentConfirmationInputSchema
>;

const AutomatedPaymentConfirmationOutputSchema = z.object({
  confirmationMessage: z
    .string()
    .describe('The automated confirmation message acknowledging the payment.'),
});
export type AutomatedPaymentConfirmationOutput = z.infer<
  typeof AutomatedPaymentConfirmationOutputSchema
>;

export async function automatedPaymentConfirmation(
  input: AutomatedPaymentConfirmationInput
): Promise<AutomatedPaymentConfirmationOutput> {
  return automatedPaymentConfirmationFlow(input);
}

const prompt = ai.definePrompt({
  name: 'automatedPaymentConfirmationPrompt',
  input: {schema: AutomatedPaymentConfirmationInputSchema},
  output: {schema: AutomatedPaymentConfirmationOutputSchema},
  prompt: `You are a helpful assistant in a group chat. When a member posts a message indicating a payment, you will respond with a confirmation message.

  Message: {{{message}}}

  If the message contains a payment amount (e.g., "Rs 250 paid"), generate a confirmation message including the amount paid.
  If no payment amount is found, respond with an empty string.
  `,
});

const automatedPaymentConfirmationFlow = ai.defineFlow(
  {
    name: 'automatedPaymentConfirmationFlow',
    inputSchema: AutomatedPaymentConfirmationInputSchema,
    outputSchema: AutomatedPaymentConfirmationOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
