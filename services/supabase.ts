import { createClient } from '@supabase/supabase-js';
import { User, Profile, Match, Message } from '../types';

// Initialize Supabase Client
const supabaseUrl = 'https://qbqdvaqgknkqedqiozfx.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFicWR2YXFna25rcWVkcWlvemZ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjM4MDMyMDcsImV4cCI6MjA3OTM3OTIwN30.q7r7laDxm2adejSGOqz6vNmXX1Yh-IZWT6UubDrwEt4';

export const supabase = createClient(supabaseUrl, supabaseKey);

// Helper to map DB snake_case to app camelCase
const mapProfile = (data: any): Profile => ({
  id: data.id,
  userId: data.id, // In our schema, the profile ID matches the Auth ID
  name: data.name || '',
  age: data.age || 18,
  pronouns: data.pronouns || '',
  city: data.city || '',
  bio: data.bio || '',
  interests: data.interests || [],
  photos: data.photos || [],
  isVerified: data.is_verified || false,
  distance: Math.floor(Math.random() * 10) + 1, // Mock distance since we don't have geo-queries setup yet
});

export const api = {
  auth: {
    getSession: async (): Promise<User | null> => {
      const { data } = await supabase.auth.getSession();
      if (data.session?.user) {
        return { 
          id: data.session.user.id, 
          email: data.session.user.email!, 
          hasCompletedOnboarding: false // Checked via profile fetching in App.tsx
        };
      }
      return null;
    },

    signIn: async (email: string, password?: string) => {
      if (!password) throw new Error("Password required");
      
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      
      if (error) throw error;
      
      return { 
        user: data.user ? { id: data.user.id, email: data.user.email!, hasCompletedOnboarding: false } : null, 
        error 
      };
    },

    signUp: async (email: string, password?: string) => {
      if (!password) throw new Error("Password required");
      
      // Standard signup. 
      // IMPORTANT: "Confirm Email" must be disabled in Supabase Dashboard -> Auth -> Providers -> Email
      // for this to return a valid session immediately.
      const { data, error } = await supabase.auth.signUp({ 
        email, 
        password,
      });
      
      if (error) throw error;

      // If data.session is null here, it means Confirm Email is still ON in Supabase dashboard.
      // But we return the user object to let the UI try to proceed.
      return { 
        user: data.user ? { id: data.user.id, email: data.user.email!, hasCompletedOnboarding: false } : null, 
        error 
      };
    },

    signOut: async () => {
      await supabase.auth.signOut();
    }
  },
  db: {
    getProfile: async (userId: string): Promise<Profile | null> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle(); // Use maybeSingle to avoid errors if row is missing
      
      if (error) {
        console.error("Error fetching profile:", error);
        return null;
      }
      if (!data) return null;
      
      return mapProfile(data);
    },
    
    getProfileById: async (userId: string): Promise<Profile | null> => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
        
      if (!data || error) return null;
      return mapProfile(data);
    },

    updateProfile: async (profile: Partial<Profile>) => {
      const dbProfile = {
        id: profile.userId, // id is the PK and matches auth.uid()
        name: profile.name,
        age: profile.age,
        pronouns: profile.pronouns,
        city: profile.city,
        bio: profile.bio,
        interests: profile.interests,
        photos: profile.photos,
        is_verified: profile.isVerified,
        updated_at: new Date().toISOString()
      };

      // We use upsert to handle both creation (if missed) and updates
      const { error } = await supabase
        .from('profiles')
        .upsert(dbProfile);
      
      if (error) throw error;
    },

    verifyUser: async (userId: string) => {
      const { error } = await supabase
        .from('profiles')
        .update({ is_verified: true })
        .eq('id', userId);
      
      if (error) throw error;
      return true;
    },

    getFeed: async (currentUserId: string): Promise<Profile[]> => {
      // 1. Get IDs I have already liked
      const { data: likes } = await supabase
        .from('likes')
        .select('liked_user_id')
        .eq('user_id', currentUserId);
      
      const likedIds = likes?.map(l => l.liked_user_id) || [];
      likedIds.push(currentUserId); // Exclude self

      // 2. Fetch profiles not in that list
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*')
        .limit(20);

      if (!profiles) return [];

      return profiles
        .filter(p => !likedIds.includes(p.id))
        .map(mapProfile);
    },

    likeUser: async (currentUserId: string, targetUserId: string): Promise<boolean> => {
      // 1. Insert Like
      const { error } = await supabase
        .from('likes')
        .insert({ user_id: currentUserId, liked_user_id: targetUserId });
      
      if (error) {
        console.warn("Like already exists or error", error);
      }

      // 2. Check for Match (Did they like me?)
      const { data: reciprocal } = await supabase
        .from('likes')
        .select('*')
        .eq('user_id', targetUserId)
        .eq('liked_user_id', currentUserId)
        .single();

      if (reciprocal) {
        // It's a match! Check if match record already exists
        const { data: existingMatch } = await supabase
          .from('matches')
          .select('id')
          .contains('users', [currentUserId, targetUserId])
          .single();

        if (!existingMatch) {
            const { error: matchError } = await supabase
            .from('matches')
            .insert({
                users: [currentUserId, targetUserId],
                last_message: "It's a match!",
                last_message_time: new Date().toISOString()
            });
            if (!matchError) return true;
        } else {
            return true; // Already matched
        }
      }

      return false;
    },

    getMatches: async (currentUserId: string): Promise<Match[]> => {
      const { data, error } = await supabase
        .from('matches')
        .select('*')
        .contains('users', [currentUserId])
        .order('last_message_time', { ascending: false });

      if (error || !data) return [];

      return data.map((m: any) => ({
        id: m.id,
        users: m.users,
        createdAt: m.created_at,
        lastMessage: m.last_message,
        lastMessageTime: m.last_message_time
      }));
    },

    getMessages: async (matchId: string): Promise<Message[]> => {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('match_id', matchId)
        .order('created_at', { ascending: true });

      if (error || !data) return [];

      return data.map((m: any) => ({
        id: m.id,
        matchId: m.match_id,
        senderId: m.sender_id,
        text: m.text,
        createdAt: m.created_at,
        read: m.read
      }));
    },

    sendMessage: async (matchId: string, senderId: string, text: string) => {
      const timestamp = new Date().toISOString();
      
      // 1. Insert Message
      await supabase
        .from('messages')
        .insert({
          match_id: matchId,
          sender_id: senderId,
          text: text,
          created_at: timestamp
        });

      // 2. Update Match last_message
      await supabase
        .from('matches')
        .update({
          last_message: text,
          last_message_time: timestamp
        })
        .eq('id', matchId);
    }
  }
};