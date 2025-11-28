export interface User {
  id: string;
  email: string;
  hasCompletedOnboarding: boolean;
}

export interface Profile {
  id: string;
  userId: string;
  name: string;
  age: number;
  pronouns: string;
  city: string;
  bio: string;
  interests: string[];
  photos: string[];
  isVerified: boolean;
  distance?: number; // Mock distance
}

export interface Match {
  id: string;
  users: [string, string];
  createdAt: string;
  lastMessage?: string;
  lastMessageTime?: string;
}

export interface Message {
  id: string;
  matchId: string;
  senderId: string;
  text: string;
  createdAt: string;
  read: boolean;
}

// For the Swipe Feed
export type SwipeDirection = 'left' | 'right';
