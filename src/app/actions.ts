'use server';

import {
  automatedPaymentConfirmation,
} from '@/ai/flows/automated-payment-confirmation';
import { getDueAdvanceInquiry } from '@/ai/flows/due-advance-inquiry';

export type BotResponse = {
    text: string | null;
    isPayment: boolean;
    paymentAmount: number;
}


export async function handleBotReply(messageText: string, userName: string): Promise<BotResponse> {
  try {
    const paymentConfirmationResult = await automatedPaymentConfirmation({ message: messageText, userName });
    
    if (paymentConfirmationResult.isPayment && paymentConfirmationResult.confirmationMessage) {
        return {
            text: paymentConfirmationResult.confirmationMessage,
            isPayment: true,
            paymentAmount: paymentConfirmationResult.amount
        };
    }
    
    // Check if the bot is mentioned
    if (messageText.toLowerCase().includes('@jia')) {
        const dueAdvanceResult = await getDueAdvanceInquiry({ query: messageText });
        if (dueAdvanceResult.response) {
            return {
                text: dueAdvanceResult.response,
                isPayment: false,
                paymentAmount: 0
            };
        }
    }
    
    return { text: null, isPayment: false, paymentAmount: 0 };

  } catch (error) {
    console.error('Error handling bot reply:', error);
    return { text: "I'm having a little trouble right now. Please try again later.", isPayment: false, paymentAmount: 0 };
  }
}
