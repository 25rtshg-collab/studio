import { PlaceHolderImages } from './placeholder-images';

export type Member = {
  id: string;
  name: string;
  avatarUrl: string;
  avatarHint: string;
  due: number;
  advance: number;
};

export type Message = {
  id: string;
  memberId: string;
  text: string;
  timestamp: any;
  replyToId?: string;
};

const avatarMap = PlaceHolderImages.reduce((acc, img) => {
  acc[img.id] = { url: img.imageUrl, hint: img.imageHint };
  return acc;
}, {} as Record<string, { url: string; hint: string }>);

export const members: Member[] = [
  { id: 'user1', name: 'Alice', avatarUrl: avatarMap.user1.url, avatarHint: avatarMap.user1.hint, due: 250, advance: 0 },
  { id: 'user2', name: 'Bob', avatarUrl: avatarMap.user2.url, avatarHint: avatarMap.user2.hint, due: 0, advance: 500 },
  { id: 'user3', name: 'Charlie', avatarUrl: avatarMap.user3.url, avatarHint: avatarMap.user3.hint, due: 100, advance: 0 },
  { id: 'user4', name: 'Diana', avatarUrl: avatarMap.user4.url, avatarHint: avatarMap.user4.hint, due: 0, advance: 0 },
  { id: 'user5', name: 'Eve', avatarUrl: avatarMap.user5.url, avatarHint: avatarMap.user5.hint, due: 75, advance: 0 },
  { id: 'user6', name: 'Frank', avatarUrl: avatarMap.user6.url, avatarHint: avatarMap.user6.hint, due: 0, advance: 120 },
  { id: 'user7', name: 'Grace', avatarUrl: avatarMap.user7.url, avatarHint: avatarMap.user7.hint, due: 300, advance: 0 },
  { id: 'user8', name: 'Heidi', avatarUrl: avatarMap.user8.url, avatarHint: avatarMap.user8.hint, due: 0, advance: 0 },
  { id: "user9", name: "Ivan", avatarUrl: avatarMap.user9.url, avatarHint: avatarMap.user9.hint, due: 50, advance: 0 },
  { id: "user10", name: "Judy", avatarUrl: avatarMap.user10.url, avatarHint: avatarMap.user10.hint, due: 0, advance: 200 },
  { id: "user11", name: "Mallory", avatarUrl: avatarMap.user11.url, avatarHint: avatarMap.user11.hint, due: 0, advance: 0 },
  { id: 'bot', name: 'GroupChatBot', avatarUrl: avatarMap.bot.url, avatarHint: avatarMap.bot.hint, due: 0, advance: 0 },
];
