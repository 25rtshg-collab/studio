'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import type { Member, Message } from '@/lib/data';
import { handleBotReply } from '@/app/actions';
import { UserList } from './user-list';
import { ChatMessage } from './chat-message';
import { MessageForm } from './message-form';
import { SidebarProvider, Sidebar, SidebarTrigger, SidebarInset, SidebarHeader, SidebarContent } from '@/components/ui/sidebar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from '@/hooks/use-mobile';

type ChatViewProps = {
  members: Member[];
  initialMessages: Message[];
};

export function ChatView({ members: initialMembers, initialMessages }: ChatViewProps) {
  const [members, setMembers] = useState<Member[]>(initialMembers);
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [currentUser] = useState<Member>(members[0]);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [isSending, setIsSending] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const membersById = useMemo(() => new Map(members.map(m => [m.id, m])), [members]);
  const messagesById = useMemo(() => new Map(messages.map(m => [m.id, m])), [messages]);

  useEffect(() => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('div[style*="overflow: scroll"]');
        if (viewport) {
             viewport.scrollTop = viewport.scrollHeight;
        }
    }
  }, [messages]);


  const findMember = (id: string) => membersById.get(id)!;
  const findMessage = (id: string) => messagesById.get(id);

  const handleSendMessage = async (text: string, replyToId?: string) => {
    if (isSending) return;
    setIsSending(true);

    const userMessage: Message = {
      id: `msg${Date.now()}`,
      memberId: currentUser.id,
      text,
      timestamp: new Date(),
      replyToId,
    };
    setMessages((prev) => [...prev, userMessage]);
    setReplyTo(null);
    
    try {
        const botResponse = await handleBotReply(text);

        if (botResponse.text) {
            const botMessage: Message = {
                id: `msg${Date.now() + 1}`,
                memberId: 'bot',
                text: botResponse.text,
                timestamp: new Date(),
                replyToId: botResponse.isPayment ? userMessage.id : undefined,
            };
            setMessages((prev) => [...prev, botMessage]);
            
            if (botResponse.isPayment && botResponse.paymentAmount > 0) {
                setMembers(prevMembers => prevMembers.map(member => {
                    if (member.id === currentUser.id) {
                        const newDue = member.due - botResponse.paymentAmount;
                        return { ...member, due: newDue < 0 ? 0 : newDue, advance: member.advance + (newDue < 0 ? Math.abs(newDue) : 0) };
                    }
                    return member;
                }));
                 toast({
                    title: "Payment Recorded",
                    description: `₹${botResponse.paymentAmount} paid by ${currentUser.name} has been recorded.`,
                 });
            }
        }
    } catch (e) {
        toast({
          variant: "destructive",
          title: "An error occurred.",
          description: "Could not get a response from the bot.",
        })
    } finally {
        setIsSending(false);
    }
  };

  return (
    <SidebarProvider defaultOpen={!isMobile}>
      <Sidebar>
          <SidebarContent className="p-0">
             <ScrollArea className="h-full">
                <UserList users={members} currentUser={currentUser} />
             </ScrollArea>
          </SidebarContent>
      </Sidebar>
      <SidebarInset className="flex flex-col h-screen max-h-screen">
          <header className="flex items-center shrink-0 gap-4 p-4 border-b bg-card">
              <SidebarTrigger className="md:hidden" />
              <h1 className="text-xl font-bold tracking-tight">GroupChatBot</h1>
          </header>
          <div className="flex-1 overflow-hidden">
            <ScrollArea className="h-full" ref={scrollAreaRef}>
                <div className="p-4 space-y-6">
                {messages.map((msg) => {
                    const sender = findMember(msg.memberId);
                    if (!sender) return null;
                    const repliedToMessage = msg.replyToId ? findMessage(msg.replyToId) : undefined;
                    const repliedToSender = repliedToMessage ? findMember(repliedToMessage.memberId) : undefined;
                    return (
                    <ChatMessage
                        key={msg.id}
                        message={msg}
                        sender={sender}
                        isCurrentUser={sender.id === currentUser.id}
                        onReply={setReplyTo}
                        repliedToMessage={repliedToMessage}
                        repliedToSender={repliedToSender}
                    />
                    );
                })}
                </div>
            </ScrollArea>
          </div>
          <MessageForm
            onSubmit={handleSendMessage}
            replyTo={replyTo}
            onClearReply={() => setReplyTo(null)}
            isSending={isSending}
          />
      </SidebarInset>
    </SidebarProvider>
  );
}
