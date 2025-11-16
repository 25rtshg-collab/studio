import { members, initialMessages } from '@/lib/data';
import { ChatView } from '@/components/chat/chat-view';

export default function Home() {
  return (
    <main className="h-full">
      <ChatView members={members} initialMessages={initialMessages} />
    </main>
  );
}
