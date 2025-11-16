import type { Member } from '@/lib/data';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';
import { Bot, User } from 'lucide-react';

type UserListProps = {
  users: Member[];
  currentUser: Member;
};

export function UserList({ users, currentUser }: UserListProps) {
  return (
    <div className="p-2 space-y-1">
      <h2 className="text-lg font-semibold px-2 my-2">Members</h2>
      <ul className="space-y-1">
        {users.map((user) => (
          <li key={user.id}>
            <div
              className={cn(
                'flex items-center gap-3 p-2 rounded-md transition-colors',
                currentUser.id === user.id ? 'bg-sidebar-accent text-sidebar-accent-foreground' : 'hover:bg-sidebar-accent/50'
              )}
            >
              <Avatar className="h-8 w-8">
                <AvatarImage src={user.avatarUrl} alt={user.name} data-ai-hint={user.avatarHint} />
                <AvatarFallback>
                  {user.id === 'bot' ? <Bot className="h-5 w-5" /> : <User className="h-5 w-5" />}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 overflow-hidden">
                <p className="font-medium truncate">{user.name}</p>
                <p className={cn(
                    "text-xs truncate",
                    user.id === 'bot' ? 'text-muted-foreground' : (user.due > 0 ? "text-destructive/80" : "text-green-600")
                )}>
                    {user.id === 'bot' ? 'Bot' : (user.due > 0 ? `Due: ₹${user.due}` : (user.advance > 0 ? `Adv: ₹${user.advance}` : 'Settled'))}
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
