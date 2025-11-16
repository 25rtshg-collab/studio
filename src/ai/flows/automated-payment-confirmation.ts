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
  userName: z.string().describe("The name of the user who sent the message."),
});
export type AutomatedPaymentConfirmationInput = z.infer<
  typeof AutomatedPaymentConfirmationInputSchema
>;

const AutomatedPaymentConfirmationOutputSchema = z.object({
  isPayment: z.boolean().describe('Whether the message is a payment notification.'),
  amount: z.number().describe('The payment amount detected in the message. 0 if not a payment.'),
  confirmationMessage: z
    .string()
    .describe('The automated confirmation message acknowledging the payment. Empty if not a payment.'),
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
  prompt: `You are an expert at detecting payment notifications in a chat message. Your task is to determine if a message is a payment notification, extract the amount, and generate a confirmation message.

  Analyze the following message sent by "{{userName}}":
  Message: "{{message}}"

  - If the message is a payment notification (e.g., "Paid Rs 250", "250", "sent 500"), set isPayment to true.
  - Extract the numerical amount. The currency is Rs.
  - Generate a confirmation message like "Payment of Rs [amount] from {{userName}} confirmed."
  - If the message is not a payment notification, set isPayment to false, amount to 0, and confirmationMessage to an empty string.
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
