'use client';

import { useState, useRef, useEffect } from 'react';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Send, X, Loader2 } from 'lucide-react';
import type { Message } from '@/lib/data';

type MessageFormProps = {
  onSubmit: (text: string, replyToId?: string) => Promise<void>;
  replyTo: Message | null;
  onClearReply: () => void;
  isSending: boolean;
};

export function MessageForm({ onSubmit, replyTo, onClearReply, isSending }: MessageFormProps) {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (replyTo) {
      textareaRef.current?.focus();
    }
  }, [replyTo]);
  
  useEffect(() => {
    const textarea = textareaRef.current;
    if (textarea) {
        textarea.style.height = 'auto';
        textarea.style.height = `${textarea.scrollHeight}px`;
    }
  }, [text]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim()) {
      onSubmit(text, replyTo?.id);
      setText('');
    }
  };

  return (
    <div className="shrink-0 bg-card border-t p-2 sm:p-4">
        {replyTo && (
          <div className="mb-2 p-2 bg-muted rounded-md flex justify-between items-center animate-in fade-in-20">
            <div>
              <p className="text-sm font-semibold text-primary">Replying to...</p>
              <p className="text-sm text-muted-foreground truncate">{replyTo.text}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={onClearReply} className="h-8 w-8 shrink-0">
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
        <form onSubmit={handleSubmit} className="flex items-end gap-2">
          <Textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Type a message..."
            className="min-h-[40px] max-h-32 resize-none"
            rows={1}
            disabled={isSending}
          />
          <Button type="submit" size="icon" disabled={!text.trim() || isSending} className="shrink-0 bg-accent hover:bg-accent/90 text-accent-foreground">
            {isSending ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </Button>
        </form>
    </div>
  );
}
