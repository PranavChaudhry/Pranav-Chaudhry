import { User, Profile, Match, Message } from '../types';

// Mock Data
const MOCK_PROFILES: Profile[] = [
  {
    id: 'p1',
    userId: 'u2',
    name: 'Maya',
    age: 23,
    pronouns: 'she/her',
    city: 'Brooklyn',
    bio: 'Art student 🎨 looking for coffee dates and museum hops. Gemini ♊️',
    interests: ['Art', 'Coffee', 'Museums', 'Indie Music'],
    photos: ['https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&h=700&fit=crop', 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500&h=700&fit=crop'],
    isVerified: true,
    distance: 2,
  },
  {
    id: 'p2',
    userId: 'u3',
    name: 'Zara',
    age: 28,
    pronouns: 'she/they',
    city: 'Manhattan',
    bio: 'Tech consultant by day, DJ by night. Looking for someone to vibe with. 🎧',
    interests: ['Music', 'Tech', 'Nightlife', 'Travel'],
    photos: ['https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&h=700&fit=crop', 'https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=500&h=700&fit=crop'],
    isVerified: false,
    distance: 5,
  },
  {
    id: 'p3',
    userId: 'u4',
    name: 'Elena',
    age: 26,
    pronouns: 'they/them',
    city: 'Queens',
    bio: 'Plant parent 🌱 and poetry lover. Let\'s go to a book reading?',
    interests: ['Plants', 'Poetry', 'Books', 'Hiking'],
    photos: ['https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=500&h=700&fit=crop', 'https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=500&h=700&fit=crop'],
    isVerified: true,
    distance: 8,
  },
];

// Local Storage Keys
const STORAGE_KEYS = {
  USER: 'lunalove_user',
  PROFILES: 'lunalove_profiles',
  MATCHES: 'lunalove_matches',
  MESSAGES: 'lunalove_messages',
  LIKES: 'lunalove_likes', // Set of userIds liked by current user
};

// Helper to simulate network delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const mockSupabase = {
  auth: {
    getSession: async () => {
      const userStr = localStorage.getItem(STORAGE_KEYS.USER);
      return userStr ? JSON.parse(userStr) : null;
    },
    signIn: async (email: string) => {
      await delay(800);
      // Simulating login - in a real app, we'd check password
      const user: User = { id: 'u1', email, hasCompletedOnboarding: !!localStorage.getItem('lunalove_my_profile') };
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      return { user, error: null };
    },
    signUp: async (email: string) => {
      await delay(1000);
      const user: User = { id: 'u1', email, hasCompletedOnboarding: false };
      localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      return { user, error: null };
    },
    signOut: async () => {
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
  },
  db: {
    getProfile: async (userId: string): Promise<Profile | null> => {
      if (userId === 'u1') {
        const p = localStorage.getItem('lunalove_my_profile');
        return p ? JSON.parse(p) : null;
      }
      return MOCK_PROFILES.find(p => p.userId === userId) || null;
    },
    updateProfile: async (profile: Profile) => {
      await delay(500);
      localStorage.setItem('lunalove_my_profile', JSON.stringify(profile));
      // Update user state as well
      const userStr = localStorage.getItem(STORAGE_KEYS.USER);
      if (userStr) {
        const user = JSON.parse(userStr);
        user.hasCompletedOnboarding = true;
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
      }
    },
    verifyUser: async (userId: string) => {
      await delay(1500);
      // Update the local profile
      const profileStr = localStorage.getItem('lunalove_my_profile');
      if (profileStr) {
        const profile = JSON.parse(profileStr);
        profile.isVerified = true;
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(profile));
      }
      return true;
    },
    getFeed: async (excludeIds: string[]): Promise<Profile[]> => {
      await delay(300);
      const liked = JSON.parse(localStorage.getItem(STORAGE_KEYS.LIKES) || '[]');
      return MOCK_PROFILES.filter(p => !excludeIds.includes(p.userId) && !liked.includes(p.userId));
    },
    likeUser: async (currentUserId: string, targetUserId: string): Promise<boolean> => {
      await delay(200);
      const likes = JSON.parse(localStorage.getItem(STORAGE_KEYS.LIKES) || '[]');
      likes.push(targetUserId);
      localStorage.setItem(STORAGE_KEYS.LIKES, JSON.stringify(likes));

      // Mock 50% chance of match for demo purposes if it's not already matched
      const isMatch = Math.random() > 0.5; 
      if (isMatch) {
        const matches = JSON.parse(localStorage.getItem(STORAGE_KEYS.MATCHES) || '[]');
        const newMatch: Match = {
          id: `m_${Date.now()}`,
          users: [currentUserId, targetUserId],
          createdAt: new Date().toISOString(),
          lastMessage: "It's a match!",
          lastMessageTime: new Date().toISOString(),
        };
        matches.push(newMatch);
        localStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(matches));
      }
      return isMatch;
    },
    getMatches: async (currentUserId: string): Promise<Match[]> => {
      await delay(300);
      const matches = JSON.parse(localStorage.getItem(STORAGE_KEYS.MATCHES) || '[]');
      return matches;
    },
    getMessages: async (matchId: string): Promise<Message[]> => {
      const messages = JSON.parse(localStorage.getItem(STORAGE_KEYS.MESSAGES) || '[]');
      return messages.filter((m: Message) => m.matchId === matchId);
    },
    sendMessage: async (matchId: string, senderId: string, text: string) => {
      const messages = JSON.parse(localStorage.getItem(STORAGE_KEYS.MESSAGES) || '[]');
      const newMessage: Message = {
        id: `msg_${Date.now()}`,
        matchId,
        senderId,
        text,
        createdAt: new Date().toISOString(),
        read: false,
      };
      messages.push(newMessage);
      localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(messages));

      // Update last message in match
      const matches = JSON.parse(localStorage.getItem(STORAGE_KEYS.MATCHES) || '[]');
      const matchIndex = matches.findIndex((m: Match) => m.id === matchId);
      if (matchIndex >= 0) {
        matches[matchIndex].lastMessage = text;
        matches[matchIndex].lastMessageTime = newMessage.createdAt;
        localStorage.setItem(STORAGE_KEYS.MATCHES, JSON.stringify(matches));
      }
    },
    // Helper to get profile for a specific user ID from mock data
    getProfileById: (userId: string) => {
      if (userId === 'u1') return JSON.parse(localStorage.getItem('lunalove_my_profile') || '{}');
      return MOCK_PROFILES.find(p => p.userId === userId);
    }
  }
};