'use client';

import type { Member, Message } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { Bot, MessageSquareReply, User } from 'lucide-react';
import { format } from 'date-fns';
import { useState, useEffect } from 'react';

type ChatMessageProps = {
  message: Message;
  sender?: Member;
  isCurrentUser: boolean;
  onReply: (message: Message) => void;
  repliedToMessage?: Message;
  repliedToSender?: Member;
};

export function ChatMessage({ message, sender, isCurrentUser, onReply, repliedToMessage, repliedToSender }: ChatMessageProps) {
  const [formattedTimestamp, setFormattedTimestamp] = useState<string | null>(null);

  useEffect(() => {
    if (message.timestamp && typeof message.timestamp.toDate === 'function') {
      setFormattedTimestamp(format(message.timestamp.toDate(), 'p'));
    } else if (message.timestamp) {
      // Fallback for cases where timestamp might not be a Firestore Timestamp
      try {
        const date = new Date(message.timestamp);
        if (!isNaN(date.getTime())) {
          setFormattedTimestamp(format(date, 'p'));
        }
      } catch (e) {
        // Do nothing if date is invalid
      }
    }
  }, [message.timestamp]);
  
  const senderName = sender?.name || 'User';
  const senderAvatar = sender?.avatarUrl || '';
  const senderAvatarHint = sender?.avatarHint || 'person portrait';


  return (
    <div className={cn('flex items-start gap-3 group/message', isCurrentUser && 'flex-row-reverse')}>
      <Avatar className="h-8 w-8">
        <AvatarImage src={senderAvatar} alt={senderName} data-ai-hint={senderAvatarHint} />
        <AvatarFallback>
            {sender?.id === 'bot' ? <Bot className="h-5 w-5" /> : <User className="h-5 w-5" />}
        </AvatarFallback>
      </Avatar>
      <div className={cn('flex flex-col gap-1 items-start', isCurrentUser && 'items-end')}>
        <div className="flex items-center gap-2">
            {!isCurrentUser && <p className="font-medium text-sm">{senderName}</p>}
            {formattedTimestamp && <p className="text-xs text-muted-foreground">{formattedTimestamp}</p>}
        </div>
        <div className="flex items-end gap-2">
            {!isCurrentUser && <div className="w-7 md:hidden"></div>}
            <Card className={cn(
                'rounded-2xl max-w-sm md:max-w-md lg:max-w-lg shadow-sm',
                isCurrentUser ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-card rounded-bl-none'
            )}>
                <CardContent className="p-3">
                    {repliedToMessage && repliedToSender && (
                        <a href={`#msg-${repliedToMessage.id}`} className="mb-2 block p-2 bg-black/10 rounded-md border-l-2 border-primary/50 hover:bg-black/20 transition-colors">
                            <p className="font-semibold text-xs">{repliedToSender.name}</p>
                            <p className="text-xs opacity-80 truncate">{repliedToMessage.text}</p>
                        </a>
                    )}
                    <p className="whitespace-pre-wrap">{message.text}</p>
                </CardContent>
            </Card>
             <Button 
                variant="ghost" 
                size="icon" 
                className="h-7 w-7 opacity-0 group-hover/message:opacity-100 transition-opacity md:hidden"
                onClick={() => onReply(message)}
            >
                <MessageSquareReply className="h-4 w-4" />
            </Button>
        </div>
      </div>
       <Button 
        variant="ghost" 
        size="icon" 
        className="h-7 w-7 opacity-0 group-hover/message:opacity-100 transition-opacity hidden md:flex"
        onClick={() => onReply(message)}
      >
        <MessageSquareReply className="h-4 w-4" />
      </Button>
    </div>
  );
}
