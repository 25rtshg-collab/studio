'use client';

import { useUser, FirebaseClientProvider } from '@/firebase';
import { ChatView } from '@/components/chat/chat-view';
import Login from '@/app/login/page';
import { members } from '@/lib/data';

function App() {
  const { user, isUserLoading } = useUser();

  if (isUserLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  return <ChatView members={members} />;
}

export default function Home() {
  return (
    <FirebaseClientProvider>
      <main className="h-full">
        <App />
      </main>
    </FirebaseClientProvider>
  );
}
