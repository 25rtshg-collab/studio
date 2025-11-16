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
import { collection, doc, serverTimestamp, query, orderBy, limit, runTransaction, getDoc } from 'firebase/firestore';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Button } from '../ui/button';
import { LogOut } from 'lucide-react';


type ChatViewProps = {
  members: Member[];
};

export function ChatView({ members: initialMembers }: ChatViewProps) {
  const { user, isUserLoading } = useUser();
  const auth = useAuth();
  const firestore = useFirestore();
  
  const usersCollectionRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return collection(firestore, 'users');
  }, [firestore]);

  const { data: usersData } = useCollection<Omit<Member, 'due'|'advance'>>(usersCollectionRef);

  const [members, setMembers] = useState<Member[]>(initialMembers);

  useEffect(() => {
    const fetchBalances = async () => {
      if (!usersData || !firestore) return;

      const memberPromises = usersData.map(async (u) => {
        const balanceDocRef = doc(firestore, 'users', u.id, 'accountBalances', 'balance');
        const balanceSnap = await getDoc(balanceDocRef);
        let balance = 0;
        if (balanceSnap.exists()) {
          balance = balanceSnap.data().balance || 0;
        }
        return {
          ...u,
          due: balance < 0 ? Math.abs(balance) : 0,
          advance: balance > 0 ? balance : 0,
        };
      });
      const resolvedMembers = await Promise.all(memberPromises);
       const botMember = initialMembers.find(m => m.id === 'bot');
       if(botMember) {
         resolvedMembers.push(botMember);
       }
      setMembers(resolvedMembers);
    };

    fetchBalances();
    // Re-fetch balances when usersData changes
  }, [usersData, firestore, initialMembers]);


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
        const currentUserFromList = membersById.get(id);
        return {
            id: user.uid,
            name: user.displayName || 'Me',
            avatarUrl: currentUserFromList?.avatarUrl || user.photoURL || '',
            avatarHint: currentUserFromList?.avatarHint || 'person portrait',
            due: currentUserFromList?.due || 0,
            advance: currentUserFromList?.advance || 0,
        };
    }
    return membersById.get(id);
  };
  const findMessage = (id: string) => messagesById.get(id);

  const handleSendMessage = async (text: string, replyToId?: string) => {
    if (isSending || !user || !messagesCollectionRef || !firestore) return;
    setIsSending(true);

    const userMessage: Omit<MessageType, 'id' | 'timestamp'> & {replyToId?: string} = {
      userId: user.uid,
      text,
    };
    if (replyToId) {
        userMessage.replyToId = replyToId;
    }
    
    const messageWithTimestamp = {
        ...userMessage,
        timestamp: serverTimestamp(),
    }
    
    // Optimistically add user message
    const tempUserMessageId = `temp-${Date.now()}`;
    addDocumentNonBlocking(messagesCollectionRef, messageWithTimestamp);
    
    setReplyTo(null);
    
    try {
        const botResponse = await handleBotReply(text, user.displayName || "User");

        if (botResponse.text) {
             const botMessage: Omit<MessageType, 'id'| 'timestamp'> & {replyToId?: string} = {
                userId: 'bot',
                text: botResponse.text,
            };
            // The bot replies to the user's message.
            botMessage.replyToId = tempUserMessageId;
            
            addDocumentNonBlocking(messagesCollectionRef, {
                ...botMessage,
                timestamp: serverTimestamp()
            });
            
            if (botResponse.isPayment && botResponse.paymentAmount > 0) {
                 const userAccountRef = doc(firestore, 'users', user.uid, 'accountBalances', 'balance');

                 try {
                    await runTransaction(firestore, async (transaction) => {
                      const balanceDoc = await transaction.get(userAccountRef);
                      const currentBalance = balanceDoc.data()?.balance || 0;
                      const newBalance = currentBalance + botResponse.paymentAmount;
                      transaction.set(userAccountRef, { balance: newBalance }, { merge: true });
                    });

                    toast({
                      title: "Payment Recorded",
                      description: `₹${botResponse.paymentAmount} from ${user.displayName} recorded.`,
                    });

                 } catch (error) {
                    console.error("Transaction failed: ", error);
                    toast({
                        variant: "destructive",
                        title: "Transaction Error",
                        description: "Could not update balance.",
                    });
                 }
            }
        }
    } catch (e) {
        console.error("Error in handleSendMessage:", e);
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

  const currentUserDetails = findMember(user?.uid || '');

  return (
    <SidebarProvider defaultOpen={!isMobile}>
      <Sidebar>
          <SidebarContent className="p-0">
             <ScrollArea className="h-full">
                {currentUserDetails && <UserList users={members} currentUser={currentUserDetails} /> }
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
                    // Don't render message if sender is not found, except for the current user's optimistic message
                    if (!sender && msg.userId !== user?.uid) return null;
                    const senderDetails = sender || findMember(user!.uid);
                    if (!senderDetails) return null;

                    const repliedToMessage = msg.replyToId ? findMessage(msg.replyToId) : undefined;
                    const repliedToSender = repliedToMessage ? findMember(repliedToMessage.userId) : undefined;
                    
                    return (
                    <ChatMessage
                        key={msg.id}
                        message={msg}
                        sender={senderDetails}
                        isCurrentUser={senderDetails.id === user?.uid}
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
