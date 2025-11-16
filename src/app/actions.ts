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

function parsePaymentAmount(message: string): number {
    const paidRegex = /(?:Rs|₹|RS)\.?\s*(\d+(\.\d{1,2})?)|(\d+(\.\d{1,2})?)\s*(?:paid|sent)/i;
    const match = message.match(paidRegex);
    if (match) {
        const amountStr = match[1] || match[3];
        if (amountStr) {
            return parseFloat(amountStr);
        }
    }
    return 0;
}

export async function handleBotReply(messageText: string): Promise<BotResponse> {
  try {
    const paymentConfirmationResult = await automatedPaymentConfirmation({ message: messageText });
    
    if (paymentConfirmationResult.confirmationMessage) {
        const amount = parsePaymentAmount(messageText);
        return {
            text: paymentConfirmationResult.confirmationMessage,
            isPayment: true,
            paymentAmount: amount
        };
    }
    
    const dueAdvanceResult = await getDueAdvanceInquiry({ query: messageText });
    if (dueAdvanceResult.response && !dueAdvanceResult.response.toLowerCase().includes("i don't have") && !dueAdvanceResult.response.toLowerCase().includes("i cannot answer")) {
        return {
            text: dueAdvanceResult.response,
            isPayment: false,
            paymentAmount: 0
        };
    }
    
    return { text: null, isPayment: false, paymentAmount: 0 };

  } catch (error) {
    console.error('Error handling bot reply:', error);
    return { text: "I'm having a little trouble right now. Please try again later.", isPayment: false, paymentAmount: 0 };
  }
}
