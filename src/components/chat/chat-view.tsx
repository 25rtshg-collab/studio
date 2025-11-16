'use client';

import { useState, useRef, useEffect, useMemo } from 'react';
import type { Member, Message as MessageType } from '@/lib/data';
import { handleBotReply } from '@/app/actions';
import { UserList } from './user-list';
import { ChatMessage } from './chat-message';
import { MessageForm } from './message-form';
import { SidebarProvider, Sidebar, SidebarTrigger, SidebarContent, SidebarFooter, SidebarInset } from '@/components/ui/sidebar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from "@/hooks/use-toast";
import { useIsMobile } from '@/hooks/use-mobile';
import { useAuth, useFirestore, useCollection, useUser, useMemoFirebase } from '@/firebase';
import { collection, doc, serverTimestamp, query, orderBy, limit } from 'firebase/firestore';
import { addDocumentNonBlocking, setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from '../ui/button';
import { LogOut } from 'lucide-react';


type ChatViewProps = {
  members: Member[];
};

export function ChatView({ members: initialMembers }: ChatViewProps) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  
  const [members, setMembers] = useState<Member[]>(initialMembers);

  const messagesCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'messages');
  }, [firestore]);
  
  const messagesQuery = useMemoFirebase(() => {
    if (!messagesCollectionRef) return null;
    return query(messagesCollectionRef, orderBy('timestamp', 'asc'), limit(50));
  }, [messagesCollectionRef]);
  
  const { data: messages, isLoading: messagesLoading } = useCollection<MessageType>(messagesQuery);
  
  const [replyTo, setReplyTo] = useState<MessageType | null>(null);
  const [isSending, setIsSending] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const isMobile = useIsMobile();

  const membersById = useMemo(() => new Map(members.map(m => [m.id, m])), [members]);
  const messagesById = useMemo(() => {
      if (!messages) return new Map();
      return new Map(messages.map(m => [m.id, m]));
  }, [messages]);


  useEffect(() => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('div[style*="overflow: scroll"]');
        if (viewport) {
             viewport.scrollTop = viewport.scrollHeight;
        }
    }
  }, [messages]);

  const findMember = (id: string) => {
    if (id === user?.uid) {
        return {
            id: user.uid,
            name: user.displayName || 'Me',
            avatarUrl: user.photoURL || '',
            avatarHint: 'person portrait',
            due: 0, 
            advance: 0
        };
    }
    return membersById.get(id);
  };
  const findMessage = (id: string) => messagesById.get(id);

  const handleSendMessage = async (text: string, replyToId?: string) => {
    if (isSending || !user || !messagesCollectionRef) return;
    setIsSending(true);

    const userMessage: Omit<MessageType, 'id' | 'timestamp'> = {
      userId: user.uid,
      text,
    };
    if (replyToId) {
        (userMessage as MessageType).replyToId = replyToId;
    }
    
    const messageWithTimestamp = {
        ...userMessage,
        timestamp: serverTimestamp(),
    }
    
    const tempUserMessageId = `temp-${Date.now()}`;
    addDocumentNonBlocking(messagesCollectionRef, messageWithTimestamp)
    
    setReplyTo(null);
    
    try {
        const botResponse = await handleBotReply(text);

        if (botResponse.text) {
             const botMessage: Omit<MessageType, 'id'| 'timestamp'> = {
                userId: 'bot',
                text: botResponse.text,
            };
            if (botResponse.isPayment) {
                (botMessage as MessageType).replyToId = tempUserMessageId;
            }
            
            addDocumentNonBlocking(messagesCollectionRef, {
                ...botMessage,
                timestamp: serverTimestamp()
            });
            
            if (botResponse.isPayment && botResponse.paymentAmount > 0 && firestore) {
                 const userAccountRef = doc(firestore, 'users', user.uid, 'accountBalances', 'balance');

                 setDocumentNonBlocking(userAccountRef, {}, {merge: true});
                
                 toast({
                    title: "Payment Recorded",
                    description: `₹${botResponse.paymentAmount} paid by ${user.displayName} has been recorded.`,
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

  if (isUserLoading) {
      return <div>Loading chat...</div>
  }

  return (
    <SidebarProvider defaultOpen={!isMobile}>
      <Sidebar>
          <SidebarContent className="p-0">
             <ScrollArea className="h-full">
                <UserList users={members} currentUser={members.find(m => m.id === user?.uid) || members[0]} />
             </ScrollArea>
          </SidebarContent>
           <SidebarFooter>
            <Button variant="ghost" onClick={() => auth?.signOut()}>
              <LogOut className="mr-2" />
              Sign Out
            </Button>
          </SidebarFooter>
      </Sidebar>
      <SidebarInset className="flex flex-col h-screen max-h-screen">
          <header className="flex items-center shrink-0 gap-4 p-4 border-b bg-card">
              <SidebarTrigger className="md:hidden" />
              <h1 className="text-xl font-bold tracking-tight">GroupChatBot</h1>
          </header>
          <div className="flex-1 overflow-hidden">
            <ScrollArea className="h-full" ref={scrollAreaRef}>
                <div className="p-4 space-y-6">
                {messages && messages.map((msg) => {
                    const sender = findMember(msg.userId);
                    if (!sender) return null;
                    const repliedToMessage = msg.replyToId ? findMessage(msg.replyToId) : undefined;
                    const repliedToSender = repliedToMessage ? findMember(repliedToMessage.userId) : undefined;
                    return (
                    <ChatMessage
                        key={msg.id}
                        message={msg}
                        sender={sender}
                        isCurrentUser={sender.id === user?.uid}
                        onReply={setReplyTo}
                        repliedToMessage={repliedToMessage}
                        repliedToSender={repliedToSender}
                    />
                    );
                })}
                {messagesLoading && <p>Loading messages...</p>}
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
