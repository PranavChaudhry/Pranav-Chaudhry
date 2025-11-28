import React, { useState, useEffect, createContext, useContext, useRef } from 'react';
import { HashRouter, Routes, Route, Navigate, useLocation, Link, useNavigate, useParams } from 'react-router-dom';
import { User, Profile, Match, Message } from './types';
import { api } from './services/supabase'; 
import { Heart, MessageCircle, User as UserIcon, Moon, ShieldCheck, Sparkles, ChevronLeft, Send, MoreVertical, X, Check, Camera, RefreshCw, Settings, MapPin, AlertCircle, LogOut, Bell, Shield } from 'lucide-react';
import { mockSupabase } from './services/mockSupabase'; // Keep for mock fallback if needed

// --- Constants ---

const SAFE_FEMALE_PHOTOS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1488426862026-3ee34a7d66df?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1516726817505-f5ed8259b4fb?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1514315384763-ba401779410f?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1520813792240-56fc4a3765a7?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1489424731084-a5d8b219a5bb?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1515202913167-d9a29880fda6?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1506956191951-7a88da4435e5?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1526080652727-5b77f74eacd2?w=500&h=700&fit=crop",
  "https://images.unsplash.com/photo-1483985988355-763728e1935b?w=500&h=700&fit=crop"
];

const COMMON_INTERESTS = ["Art", "Music", "Coffee", "Politics", "Hiking", "Books", "Cats", "Dogs", "Travel", "Cooking", "Yoga", "Gaming", "Astrology", "Photography", "Fashion", "Dancing"];

// --- Auth Context ---
interface AuthContextType {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  login: (email: string, password?: string) => Promise<void>;
  signup: (email: string, password?: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshProfile = async () => {
    if (!user) return;
    const p = await api.db.getProfile(user.id);
    setProfile(p);
  };

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      try {
        const u = await api.auth.getSession();
        setUser(u);
        if (u) {
          const p = await api.db.getProfile(u.id);
          setProfile(p);
        }
      } catch (e) {
        console.error("Session check failed", e);
      }
      setLoading(false);
    };
    init();
  }, []);

  const login = async (email: string, password?: string) => {
    setLoading(true);
    try {
      const { user: u } = await api.auth.signIn(email, password);
      setUser(u);
      if (u) {
        const p = await api.db.getProfile(u.id);
        setProfile(p);
      }
    } catch (e) {
      setLoading(false);
      throw e; 
    }
    setLoading(false);
  };

  const signup = async (email: string, password?: string) => {
    setLoading(true);
    try {
      const { user: u } = await api.auth.signUp(email, password);
      setUser(u);
      setProfile(null); 
    } catch (e) {
      setLoading(false);
      throw e;
    }
    setLoading(false);
  };

  const logout = async () => {
    await api.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, signup, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  );
};

const useAuth = () => useContext(AuthContext);

// --- Components ---

const Button: React.FC<{
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
}> = ({ children, variant = 'primary', onClick, className = '', type = 'button', disabled }) => {
  const baseStyles = "px-6 py-3 rounded-full font-semibold transition-all duration-200 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2";
  const variants = {
    primary: "bg-gradient-to-r from-luna-500 to-rose-400 text-white shadow-lg hover:shadow-xl hover:brightness-105",
    secondary: "bg-white text-luna-700 shadow-md hover:shadow-lg border border-luna-100",
    outline: "border-2 border-luna-400 text-luna-600 hover:bg-luna-50",
    ghost: "text-slate-600 hover:bg-slate-100 hover:text-luna-700",
    danger: "text-red-500 bg-red-50 hover:bg-red-100",
  };

  return (
    <button
      type={type}
      className={`${baseStyles} ${variants[variant]} ${className}`}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
};

const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement> & { label?: string }> = ({ label, className = '', ...props }) => (
  <div className="mb-4 w-full">
    {label && <label className="block text-sm font-medium text-slate-700 mb-1 ml-1">{label}</label>}
    <input
      className={`w-full px-4 py-3 rounded-xl bg-white border border-slate-200 focus:border-luna-400 focus:ring-2 focus:ring-luna-200 outline-none transition-all ${className}`}
      {...props}
    />
  </div>
);

const Badge: React.FC<{ children: React.ReactNode; color?: 'luna' | 'rose' | 'slate' }> = ({ children, color = 'luna' }) => {
  const colors = {
    luna: "bg-luna-100 text-luna-800",
    rose: "bg-rose-100 text-rose-800",
    slate: "bg-slate-100 text-slate-700",
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-medium ${colors[color]}`}>
      {children}
    </span>
  );
};

const BottomNav = () => {
  const location = useLocation();
  const isActive = (path: string) => location.pathname === path;

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 px-6 py-3 flex justify-between items-center z-50 safe-area-pb md:hidden shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
      <Link to="/feed" className={`p-2 rounded-full transition-colors ${isActive('/feed') ? 'text-rose-500 bg-rose-50' : 'text-slate-400'}`}>
        <Sparkles size={24} strokeWidth={isActive('/feed') ? 2.5 : 2} />
      </Link>
      <Link to="/matches" className={`p-2 rounded-full transition-colors ${isActive('/matches') ? 'text-luna-600 bg-luna-50' : 'text-slate-400'}`}>
        <MessageCircle size={24} strokeWidth={isActive('/matches') ? 2.5 : 2} />
      </Link>
      <Link to="/profile" className={`p-2 rounded-full transition-colors ${isActive('/profile') ? 'text-luna-600 bg-luna-50' : 'text-slate-400'}`}>
        <UserIcon size={24} strokeWidth={isActive('/profile') ? 2.5 : 2} />
      </Link>
    </div>
  );
};

const DesktopNav = () => {
  const { logout } = useAuth();
  return (
    <nav className="hidden md:flex fixed top-0 left-0 right-0 bg-white/80 backdrop-blur-md border-b border-slate-100 px-8 py-4 justify-between items-center z-50">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-luna-500 to-rose-400 flex items-center justify-center text-white">
          <Moon size={18} fill="currentColor" />
        </div>
        <span className="text-xl font-bold bg-gradient-to-r from-luna-600 to-rose-500 bg-clip-text text-transparent">LunaLove</span>
      </div>
      <div className="flex items-center gap-6">
        <Link to="/feed" className="font-medium text-slate-600 hover:text-luna-600 transition-colors">Discover</Link>
        <Link to="/matches" className="font-medium text-slate-600 hover:text-luna-600 transition-colors">Matches</Link>
        <Link to="/profile" className="font-medium text-slate-600 hover:text-luna-600 transition-colors">Profile</Link>
        <Button variant="ghost" onClick={logout} className="!px-4 !py-2 text-sm">Sign Out</Button>
      </div>
    </nav>
  );
};

const PageContainer: React.FC<{ children: React.ReactNode; fullWidth?: boolean }> = ({ children, fullWidth }) => (
  <div className={`min-h-screen bg-slate-50 pb-20 md:pt-20 md:pb-0 ${fullWidth ? '' : 'p-4 md:p-8 max-w-4xl mx-auto'}`}>
    {children}
  </div>
);

// --- Pages ---

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Hero */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center relative overflow-hidden">
        <div className="absolute top-0 left-0 w-64 h-64 bg-luna-200 rounded-full filter blur-3xl opacity-30 -translate-x-1/2 -translate-y-1/2"></div>
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-rose-200 rounded-full filter blur-3xl opacity-30 translate-x-1/3 translate-y-1/3"></div>

        <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-luna-500 to-rose-400 flex items-center justify-center text-white mb-6 shadow-xl shadow-luna-200 animate-fade-in">
          <Moon size={40} fill="currentColor" />
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold text-slate-900 mb-6 tracking-tight animate-slide-up">
          Luna<span className="text-rose-500">Love</span>
        </h1>
        <p className="text-xl text-slate-600 mb-10 max-w-md leading-relaxed animate-slide-up" style={{animationDelay: '0.1s'}}>
          A safe and simple space for queer women to meet, chat, and build genuine connections.
        </p>
        
        <div className="flex flex-col gap-4 w-full max-w-xs animate-slide-up" style={{animationDelay: '0.2s'}}>
          <Link to="/auth?mode=signup">
            <Button className="w-full text-lg">Join the Community</Button>
          </Link>
          <Link to="/auth?mode=login">
            <Button variant="secondary" className="w-full text-lg">I already have an account</Button>
          </Link>
        </div>
      </div>

      {/* Values */}
      <div className="bg-slate-50 py-12 px-6">
        <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-8">
          {[
            { icon: ShieldCheck, title: "Safety First", desc: "Verified profiles and dedicated moderation to keep you safe." },
            { icon: UserIcon, title: "Queer Focused", desc: "Built exclusively for lesbian, bisexual, and queer women." },
            { icon: Heart, title: "Real Connections", desc: "More than just swiping. Find friends, dates, and community." }
          ].map((item, i) => (
            <div key={i} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center">
              <item.icon className="w-10 h-10 text-luna-500 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">{item.title}</h3>
              <p className="text-slate-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

const AuthPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login, signup } = useAuth();
  const navigate = useNavigate();
  const query = new URLSearchParams(useLocation().search);
  const isSignup = query.get('mode') === 'signup';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
        setError("Please enter both email and password.");
        return;
    }
    setError(null);
    setLoading(true);
    
    try {
      if (isSignup) {
        await signup(email, password);
        // If successful, go straight to onboarding
        navigate('/onboarding');
      } else {
        await login(email, password);
        navigate('/feed');
      }
    } catch (err: any) {
      console.error(err);
      if (err.message && err.message.includes('Email not confirmed')) {
         setError("Error: 'Confirm Email' is enabled in your Supabase dashboard. Please disable it to use dummy emails, or check your inbox.");
      } else {
         setError(err.message || "Authentication failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 relative">
      <Link to="/" className="absolute top-6 left-6 text-slate-500 hover:text-slate-800">
        <ChevronLeft />
      </Link>
      <div className="bg-white w-full max-w-md p-8 rounded-3xl shadow-xl border border-slate-100 animate-fade-in">
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-slate-800 mb-2">{isSignup ? "Create Account" : "Welcome Back"}</h2>
          <p className="text-slate-500">{isSignup ? "Join our safe space today." : "Sign in to continue your journey."}</p>
        </div>
        
        {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm flex items-start gap-2">
                <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
                <span>{error}</span>
            </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <Input 
            label="Email Address" 
            type="email" 
            placeholder="you@example.com" 
            value={email} 
            onChange={e => setEmail(e.target.value)} 
            required 
          />
          <Input 
            label="Password" 
            type="password" 
            placeholder="••••••••" 
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            required 
            minLength={6}
          />
          <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Please wait..." : (isSignup ? "Sign Up" : "Log In")}
          </Button>
        </form>
        <div className="mt-6 text-center text-sm text-slate-500">
          {isSignup ? "Already have an account?" : "New to LunaLove?"}{" "}
          <Link 
            to={isSignup ? "/auth?mode=login" : "/auth?mode=signup"} 
            className="text-luna-600 font-semibold hover:underline"
            onClick={() => { setError(null); setEmail(''); setPassword(''); }}
          >
            {isSignup ? "Log in" : "Sign up"}
          </Link>
        </div>
      </div>
    </div>
  );
};

const OnboardingPage = () => {
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<Partial<Profile>>({
    name: '',
    age: 21,
    city: '',
    pronouns: 'she/her',
    bio: '',
    interests: [],
    photos: [],
    isVerified: false
  });

  const handleNext = async () => {
    setError(null);
    if (step < 4) {
      if (step === 1 && !data.name) {
          setError("Please enter your name.");
          return;
      }
      setStep(step + 1);
    } else {
      if (!user) return;
      setLoading(true);
      try {
        const cleanPhotos = (data.photos || []).filter(p => !!p);
        
        await api.db.updateProfile({
          ...data,
          userId: user.id,
          photos: cleanPhotos,
          isVerified: false, 
        } as Profile);
        
        await refreshProfile();
        navigate('/feed');
      } catch (err: any) {
        console.error("Onboarding Error:", err);
        setError(err.message || "Failed to save profile. Please try again.");
      } finally {
        setLoading(false);
      }
    }
  };

  const toggleInterest = (interest: string) => {
    const current = data.interests || [];
    if (current.includes(interest)) {
      setData({ ...data, interests: current.filter(i => i !== interest) });
    } else {
      if (current.length < 5) {
        setData({ ...data, interests: [...current, interest] });
      }
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col p-6">
      <div className="w-full max-w-md mx-auto flex-1 flex flex-col">
        <div className="w-full h-1 bg-slate-100 mb-8 rounded-full overflow-hidden">
          <div className="h-full bg-luna-500 transition-all duration-300" style={{ width: `${(step / 4) * 100}%` }}></div>
        </div>
        
        {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-xl text-red-600 text-sm flex items-start gap-2 animate-fade-in">
                <AlertCircle size={18} className="mt-0.5 flex-shrink-0" />
                <span>{error}</span>
            </div>
        )}

        <div className="flex-1">
          {step === 1 && (
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-6 text-slate-800">The Basics</h2>
              <Input label="First Name" value={data.name} onChange={e => setData({ ...data, name: e.target.value })} placeholder="What should we call you?" />
              <Input label="Age" type="number" value={data.age} onChange={e => setData({ ...data, age: parseInt(e.target.value) })} />
              <Input label="City" value={data.city} onChange={e => setData({ ...data, city: e.target.value })} placeholder="Where are you based?" />
              <div className="mb-4">
                <label className="block text-sm font-medium text-slate-700 mb-2">Pronouns</label>
                <div className="flex gap-2 flex-wrap">
                  {['she/her', 'she/they', 'they/them'].map(p => (
                    <button
                      key={p}
                      onClick={() => setData({ ...data, pronouns: p })}
                      className={`px-4 py-2 rounded-full text-sm border transition-colors ${data.pronouns === p ? 'bg-luna-100 border-luna-500 text-luna-800' : 'border-slate-200 text-slate-600'}`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-6 text-slate-800">Your Vibe</h2>
              <div className="mb-6">
                <label className="block text-sm font-medium text-slate-700 mb-2">About You</label>
                <textarea
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 border-none focus:ring-2 focus:ring-luna-200 h-32 resize-none"
                  placeholder="I love long walks..."
                  value={data.bio}
                  onChange={e => setData({ ...data, bio: e.target.value })}
                ></textarea>
              </div>
              <label className="block text-sm font-medium text-slate-700 mb-3">Interests (Pick up to 5)</label>
              <div className="flex flex-wrap gap-2">
                {COMMON_INTERESTS.map(interest => (
                  <button
                    key={interest}
                    onClick={() => toggleInterest(interest)}
                    className={`px-4 py-2 rounded-full text-sm border transition-colors ${data.interests?.includes(interest) ? 'bg-rose-100 border-rose-400 text-rose-800' : 'border-slate-200 text-slate-600 hover:border-luna-300'}`}
                  >
                    {interest}
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-fade-in">
              <h2 className="text-3xl font-bold mb-6 text-slate-800">Photos</h2>
              <p className="text-slate-500 mb-6">Add at least one photo. Clear faces get 3x more matches!</p>
              <div className="grid grid-cols-2 gap-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="aspect-[3/4] bg-slate-100 rounded-2xl border-2 border-dashed border-slate-300 flex items-center justify-center relative overflow-hidden group">
                     {data.photos && data.photos[idx] ? (
                       <img src={data.photos[idx]} alt="Upload" className="w-full h-full object-cover" />
                     ) : (
                        <div 
                          className="text-center cursor-pointer w-full h-full flex flex-col items-center justify-center hover:bg-slate-50 transition-colors" 
                          onClick={() => {
                             const newPhotos = [...(data.photos || [])];
                             const randomPhoto = SAFE_FEMALE_PHOTOS[Math.floor(Math.random() * SAFE_FEMALE_PHOTOS.length)];
                             newPhotos[idx] = randomPhoto;
                             setData({...data, photos: newPhotos});
                          }}
                        >
                          <div className="w-8 h-8 bg-luna-100 rounded-full flex items-center justify-center mx-auto mb-2 text-luna-500">+</div>
                        </div>
                     )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="animate-fade-in text-center pt-10">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600 animate-pulse-slow">
                <ShieldCheck size={40} />
              </div>
              <h2 className="text-3xl font-bold mb-4 text-slate-800">LunaLove Pledge</h2>
              <p className="text-slate-600 mb-8 leading-relaxed">
                We are building a safe community based on kindness and respect.
                <br/><br/>
                I promise to be my authentic self, respect boundaries, and report bad behavior.
              </p>
            </div>
          )}
        </div>

        <Button onClick={handleNext} className="w-full mt-8" disabled={loading}>
          {loading ? "Saving..." : (step === 4 ? "I Agree, Let's Go!" : "Next Step")}
        </Button>
      </div>
    </div>
  );
};

const FeedPage = () => {
  const { user } = useAuth();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [matchModal, setMatchModal] = useState<Profile | null>(null);

  useEffect(() => {
    if (user) {
      api.db.getFeed(user.id).then(setProfiles);
    }
  }, [user]);

  const handleSwipe = async (direction: 'left' | 'right') => {
    if (!profiles[currentIndex] || !user) return;
    const targetId = profiles[currentIndex].userId;
    
    // Optimistic UI update
    setCurrentIndex(prev => prev + 1);

    if (direction === 'right') {
      const isMatch = await api.db.likeUser(user.id, targetId);
      if (isMatch) {
        setMatchModal(profiles[currentIndex]);
      }
    }
  };

  const currentProfile = profiles[currentIndex];

  if (!user) return null;
  
  if (currentIndex >= profiles.length) {
    return (
      <PageContainer>
        <div className="flex flex-col items-center justify-center h-[60vh] text-center p-6">
          <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mb-6">
            <Sparkles className="text-slate-400" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-slate-700 mb-2">No more profiles</h2>
          <p className="text-slate-500 mb-6">You've seen everyone nearby. Check back later!</p>
          <Button variant="outline" onClick={() => window.location.reload()}>Refresh Feed</Button>
        </div>
        <BottomNav />
      </PageContainer>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 overflow-hidden relative">
      <DesktopNav />
      
      {/* Cards Container */}
      <div className="h-screen w-full flex flex-col items-center justify-between pb-24 md:pt-24 md:pb-8 relative">
        
        {/* Profile Card */}
        <div className="relative w-full max-w-sm aspect-[3/4] md:h-[600px] flex-shrink-0 mt-4 md:mt-0 px-4">
           {/* Card Background (Next Profile) */}
           {profiles[currentIndex + 1] && (
             <div className="absolute top-4 left-4 right-4 bottom-4 bg-white rounded-[2.5rem] shadow-xl transform scale-95 translate-y-4 opacity-50 z-0">
                <img 
                  src={profiles[currentIndex + 1].photos[0]} 
                  className="w-full h-full object-cover rounded-[2.5rem] grayscale opacity-50"
                  alt="Next"
                />
             </div>
           )}

           {/* Active Card */}
           <div className="absolute inset-0 bg-white rounded-[2.5rem] shadow-2xl overflow-hidden z-10 border-4 border-white transform transition-transform duration-300">
             <img 
               src={currentProfile.photos[0]} 
               alt={currentProfile.name} 
               className="w-full h-full object-cover"
             />
             
             {/* Gradient Overlay */}
             <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80"></div>

             {/* Content */}
             <div className="absolute bottom-0 left-0 right-0 p-8 text-white">
                <div className="flex items-end gap-3 mb-2">
                   <h2 className="text-4xl font-bold leading-none">{currentProfile.name}</h2>
                   <span className="text-2xl font-medium opacity-90">{currentProfile.age}</span>
                   {currentProfile.isVerified && <ShieldCheck size={24} className="text-blue-400 fill-blue-400/20" />}
                </div>
                
                <div className="flex gap-2 mb-4">
                  <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-sm font-medium flex items-center gap-1">
                     <span className="w-2 h-2 rounded-full bg-green-400"></span>
                     {currentProfile.pronouns}
                  </div>
                  <div className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-sm font-medium flex items-center gap-1">
                     <MapPin size={12} />
                     {currentProfile.distance || 2} miles
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-6">
                   {currentProfile.interests.slice(0, 3).map((interest, i) => (
                      <span key={i} className="px-3 py-1 text-xs font-semibold bg-white/10 backdrop-blur-sm rounded-full border border-white/20">
                        {interest}
                      </span>
                   ))}
                </div>
             </div>
           </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-8 z-20 mt-4 md:mt-8">
           <button 
             onClick={() => handleSwipe('left')}
             className="w-16 h-16 rounded-full bg-white shadow-xl text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center transform hover:scale-110 active:scale-95"
           >
             <X size={32} strokeWidth={3} />
           </button>
           
           <button 
             onClick={() => handleSwipe('right')}
             className="w-20 h-20 rounded-full bg-gradient-to-tr from-luna-500 to-rose-500 shadow-xl shadow-rose-200 text-white flex items-center justify-center transform hover:scale-110 active:scale-95 transition-all"
           >
             <Heart size={40} fill="currentColor" />
           </button>
        </div>

      </div>

      {matchModal && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-6 animate-fade-in">
          <div className="bg-white rounded-3xl p-8 max-w-sm w-full text-center relative overflow-hidden">
             <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-b from-rose-100 to-white -z-10"></div>
             <div className="w-24 h-24 mx-auto bg-gradient-to-tr from-luna-500 to-rose-500 rounded-full flex items-center justify-center text-white mb-4 animate-bounce shadow-xl">
               <Heart size={48} fill="currentColor" />
             </div>
             <h2 className="text-3xl font-bold text-slate-800 mb-2">It's a Match!</h2>
             <p className="text-slate-500 mb-8">You and {matchModal.name} liked each other.</p>
             <div className="space-y-3">
               <Link to="/matches">
                 <Button className="w-full">Send a Message</Button>
               </Link>
               <Button variant="ghost" onClick={() => setMatchModal(null)} className="w-full">Keep Swiping</Button>
             </div>
          </div>
        </div>
      )}

      <BottomNav />
    </div>
  );
};

const MatchesPage = () => {
  const { user } = useAuth();
  const [matches, setMatches] = useState<Match[]>([]);
  const [profiles, setProfiles] = useState<Record<string, Profile>>({});

  useEffect(() => {
    if (user) {
      const fetchMatches = async () => {
        const data = await api.db.getMatches(user.id);
        setMatches(data);
        
        // Fetch profiles for matches
        const userIds = data.map(m => m.users.find(u => u !== user.id) as string);
        const uniqueIds = Array.from(new Set(userIds));
        
        const newProfiles: Record<string, Profile> = {};
        for (const id of uniqueIds) {
          const p = await api.db.getProfileById(id);
          if (p) newProfiles[id] = p;
        }
        setProfiles(newProfiles);
      };
      fetchMatches();
    }
  }, [user]);

  if (!user) return null;

  return (
    <PageContainer>
      <DesktopNav />
      <h1 className="text-3xl font-bold text-slate-800 mb-6">Messages</h1>
      
      <div className="space-y-2">
        {matches.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <MessageCircle size={48} className="mx-auto mb-4 opacity-50" />
            <p>No matches yet. Start swiping!</p>
          </div>
        ) : (
          matches.map(match => {
            const otherUserId = match.users.find(u => u !== user.id) as string;
            const profile = profiles[otherUserId];
            if (!profile) return null;

            return (
              <Link to={`/chat/${match.id}`} key={match.id} className="block bg-white p-4 rounded-2xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
                <div className="flex items-center gap-4">
                  <img src={profile.photos[0]} alt={profile.name} className="w-16 h-16 rounded-full object-cover" />
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-slate-800 text-lg">{profile.name}</h3>
                    <p className="text-slate-500 truncate">{match.lastMessage || "Start the conversation..."}</p>
                  </div>
                  <ChevronLeft className="rotate-180 text-slate-300" />
                </div>
              </Link>
            );
          })
        )}
      </div>
      <BottomNav />
    </PageContainer>
  );
};

const ChatPage = () => {
  const { matchId } = useParams();
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [otherProfile, setOtherProfile] = useState<Profile | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (user && matchId) {
      // 1. Get messages
      api.db.getMessages(matchId).then(setMessages);

      // 2. Get match details to find other user
      api.db.getMatches(user.id).then(async (matches) => {
        const match = matches.find(m => m.id === matchId);
        if (match) {
          const otherId = match.users.find(u => u !== user.id);
          if (otherId) {
            const p = await api.db.getProfileById(otherId);
            setOtherProfile(p);
          }
        }
      });
    }
  }, [user, matchId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async () => {
    if (!text.trim() || !user || !matchId) return;
    const msgText = text;
    setText(''); // Optimistic clear
    
    // Add locally immediately for better UX
    const optimisticMsg: Message = {
        id: 'temp-' + Date.now(),
        matchId,
        senderId: user.id,
        text: msgText,
        createdAt: new Date().toISOString(),
        read: false
    };
    setMessages(prev => [...prev, optimisticMsg]);

    await api.db.sendMessage(matchId, user.id, msgText);
    // In real app, we'd wait for subscription or re-fetch, but this is fine for now
  };

  if (!user || !matchId) return null;

  return (
    <div className="flex flex-col h-screen bg-slate-50">
      {/* Header */}
      <div className="bg-white px-4 py-3 border-b border-slate-100 flex items-center gap-4 shadow-sm z-10">
        <Link to="/matches" className="text-slate-500 hover:text-luna-600">
          <ChevronLeft />
        </Link>
        {otherProfile && (
            <div className="flex items-center gap-3">
                <img src={otherProfile.photos[0]} alt={otherProfile.name} className="w-10 h-10 rounded-full object-cover" />
                <span className="font-bold text-slate-800">{otherProfile.name}</span>
            </div>
        )}
        <div className="flex-1"></div>
        <MoreVertical className="text-slate-400" />
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isMe = msg.senderId === user.id;
          return (
            <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[75%] px-4 py-3 rounded-2xl ${isMe ? 'bg-luna-500 text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none shadow-sm'}`}>
                {msg.text}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 bg-white border-t border-slate-100 safe-area-pb">
        <div className="flex gap-2">
          <input
            className="flex-1 bg-slate-100 rounded-full px-4 py-3 outline-none focus:ring-2 focus:ring-luna-200 transition-all"
            placeholder="Type a message..."
            value={text}
            onChange={e => setText(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSend()}
          />
          <button 
            onClick={handleSend}
            disabled={!text.trim()}
            className="w-12 h-12 bg-luna-500 rounded-full text-white flex items-center justify-center disabled:opacity-50 hover:bg-luna-600 transition-colors"
          >
            <Send size={20} className="ml-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

const ProfilePage = () => {
  const { user, profile, logout } = useAuth();
  
  if (!user || !profile) return null;

  return (
    <div className="min-h-screen bg-slate-50 pb-24 md:pb-0">
      <DesktopNav />
      
      {/* Header Cover */}
      <div className="relative h-48 bg-gradient-to-r from-luna-400 to-rose-300">
        <div className="absolute -bottom-16 left-6">
          <div className="w-32 h-32 rounded-full border-4 border-white shadow-md overflow-hidden bg-white">
             {profile.photos[0] ? (
               <img src={profile.photos[0]} alt={profile.name} className="w-full h-full object-cover" />
             ) : (
               <div className="w-full h-full bg-slate-200 flex items-center justify-center text-slate-400">
                 <UserIcon size={40} />
               </div>
             )}
          </div>
        </div>
        
        {/* Settings Buttons */}
        <div className="absolute bottom-4 right-4 flex gap-2">
           <Link to="/settings">
             <button className="p-2 bg-white/20 backdrop-blur-md rounded-full text-white hover:bg-white/30 transition-colors">
               <Settings size={20} />
             </button>
           </Link>
        </div>
      </div>

      <div className="mt-20 px-6">
        <div className="flex justify-between items-start mb-4">
           <div>
             <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
               {profile.name}, {profile.age}
               {profile.isVerified && <ShieldCheck size={24} className="text-blue-500" />}
             </h1>
             <p className="text-slate-500">{profile.city} • {profile.pronouns}</p>
           </div>
           
           <Link to="/edit-profile">
             <Button variant="outline" className="!py-2 !px-4 text-sm">Edit Profile</Button>
           </Link>
        </div>

        {!profile.isVerified && (
           <Link to="/verify">
             <div className="bg-luna-50 border border-luna-100 rounded-xl p-4 flex items-center gap-4 mb-8 cursor-pointer hover:bg-luna-100 transition-colors">
               <div className="w-10 h-10 bg-luna-200 rounded-full flex items-center justify-center text-luna-700">
                 <ShieldCheck size={20} />
               </div>
               <div className="flex-1">
                 <h3 className="font-bold text-luna-800">Get Verified</h3>
                 <p className="text-sm text-luna-600">Show others you're real and get the badge.</p>
               </div>
               <ChevronLeft className="rotate-180 text-luna-400" />
             </div>
           </Link>
        )}

        <div className="space-y-6">
          <section>
            <h3 className="text-lg font-bold text-slate-800 mb-2">About</h3>
            <p className="text-slate-600 leading-relaxed">{profile.bio || "No bio yet."}</p>
          </section>

          <section>
            <h3 className="text-lg font-bold text-slate-800 mb-3">Interests</h3>
            <div className="flex flex-wrap gap-2">
              {profile.interests.map(i => (
                <Badge key={i} color="rose">{i}</Badge>
              ))}
              {(!profile.interests || profile.interests.length === 0) && (
                <span className="text-slate-400 italic">No interests added.</span>
              )}
            </div>
          </section>
        </div>
      </div>

      <BottomNav />
    </div>
  );
};

const EditProfilePage = () => {
  const { user, profile, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Partial<Profile>>({});

  useEffect(() => {
    if (profile) {
      setData({
        name: profile.name,
        bio: profile.bio,
        city: profile.city,
        interests: profile.interests,
        photos: profile.photos
      });
    }
  }, [profile]);

  const handleSave = async () => {
    if (!user) return;
    setLoading(true);
    try {
      await api.db.updateProfile({ ...data, userId: user.id } as Profile);
      await refreshProfile();
      navigate('/profile');
    } catch (error) {
      console.error(error);
    }
    setLoading(false);
  };

  const updateInterest = (interest: string) => {
    const current = data.interests || [];
    if (current.includes(interest)) {
      setData({ ...data, interests: current.filter(i => i !== interest) });
    } else {
      if (current.length < 5) setData({ ...data, interests: [...current, interest] });
    }
  };

  return (
    <PageContainer>
      <div className="flex items-center gap-4 mb-6">
        <Link to="/profile">
           <Button variant="ghost" className="!p-2 rounded-full"><ChevronLeft /></Button>
        </Link>
        <h1 className="text-2xl font-bold">Edit Profile</h1>
      </div>

      <div className="space-y-6 bg-white p-6 rounded-3xl shadow-sm border border-slate-100">
        <Input label="Name" value={data.name || ''} onChange={e => setData({...data, name: e.target.value})} />
        <Input label="City" value={data.city || ''} onChange={e => setData({...data, city: e.target.value})} />
        
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Bio</label>
          <textarea 
            className="w-full px-4 py-3 rounded-xl bg-slate-50 border-none h-32 resize-none"
            value={data.bio || ''}
            onChange={e => setData({...data, bio: e.target.value})}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-3">Interests</label>
          <div className="flex flex-wrap gap-2">
            {COMMON_INTERESTS.map(int => (
              <button 
                key={int}
                onClick={() => updateInterest(int)}
                className={`px-3 py-1 rounded-full text-sm border ${data.interests?.includes(int) ? 'bg-luna-100 border-luna-400 text-luna-800' : 'border-slate-200 text-slate-600'}`}
              >
                {int}
              </button>
            ))}
          </div>
        </div>

        <Button onClick={handleSave} disabled={loading} className="w-full">
          {loading ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </PageContainer>
  );
};

const SettingsPage = () => {
  const { logout } = useAuth();
  return (
    <PageContainer>
      <div className="flex items-center gap-4 mb-6">
        <Link to="/profile">
           <Button variant="ghost" className="!p-2 rounded-full"><ChevronLeft /></Button>
        </Link>
        <h1 className="text-2xl font-bold">Settings</h1>
      </div>

      <div className="space-y-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
           <div className="flex items-center gap-3">
             <Bell className="text-slate-400" />
             <span className="font-medium text-slate-700">Notifications</span>
           </div>
           <div className="w-10 h-6 bg-luna-500 rounded-full relative cursor-pointer">
             <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full"></div>
           </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-100 flex items-center justify-between">
           <div className="flex items-center gap-3">
             <Shield className="text-slate-400" />
             <span className="font-medium text-slate-700">Privacy Mode</span>
           </div>
           <div className="w-10 h-6 bg-slate-200 rounded-full relative cursor-pointer">
             <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full"></div>
           </div>
        </div>

        <Button variant="ghost" onClick={logout} className="w-full !justify-start text-red-500 hover:bg-red-50">
           <LogOut size={20} />
           Log Out
        </Button>
      </div>
    </PageContainer>
  );
};

const VerificationPage = () => {
  const navigate = useNavigate();
  const { user, refreshProfile } = useAuth();
  const [step, setStep] = useState<'intro' | 'challenge' | 'camera' | 'review' | 'success'>('intro');
  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(false);

  // Challenge Emoji
  const challenge = "✌️"; // Peace sign for example

  const startCamera = async () => {
    setStep('camera');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error("Camera access denied", err);
      alert("Please allow camera access to verify.");
    }
  };

  const capture = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      canvas.getContext('2d')?.drawImage(videoRef.current, 0, 0);
      setImgSrc(canvas.toDataURL('image/jpeg'));
      setStep('review');
      
      // Stop stream
      const stream = videoRef.current.srcObject as MediaStream;
      stream?.getTracks().forEach(t => t.stop());
    }
  };

  const submitVerification = async () => {
    if (!user) return;
    setLoading(true);
    await api.db.verifyUser(user.id);
    await refreshProfile();
    setStep('success');
    setLoading(false);
    setTimeout(() => navigate('/profile'), 2000);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-6 relative">
      <Link to="/profile" className="absolute top-6 left-6 p-2 bg-white/10 rounded-full">
        <X size={20} />
      </Link>

      {step === 'intro' && (
        <div className="text-center max-w-sm animate-fade-in">
          <div className="w-20 h-20 bg-luna-500 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[0_0_30px_rgba(139,92,246,0.5)]">
            <ShieldCheck size={40} />
          </div>
          <h1 className="text-3xl font-bold mb-4">Photo Verification</h1>
          <p className="text-slate-300 mb-8">
            Let's make sure you're really you. We'll ask you to copy a gesture.
            This photo won't be shown on your profile.
          </p>
          <Button onClick={() => setStep('challenge')} className="w-full">I'm Ready</Button>
        </div>
      )}

      {step === 'challenge' && (
        <div className="text-center animate-fade-in">
          <h2 className="text-2xl font-bold mb-6">Copy this gesture</h2>
          <div className="text-9xl mb-8 animate-bounce">{challenge}</div>
          <Button onClick={startCamera} className="w-full">Open Camera</Button>
        </div>
      )}

      {step === 'camera' && (
        <div className="w-full max-w-md relative rounded-3xl overflow-hidden shadow-2xl">
          <video ref={videoRef} autoPlay playsInline className="w-full h-[60vh] object-cover bg-black"></video>
          <div className="absolute bottom-8 left-0 right-0 flex justify-center">
            <button onClick={capture} className="w-20 h-20 bg-white rounded-full border-4 border-luna-500 shadow-lg"></button>
          </div>
        </div>
      )}

      {step === 'review' && imgSrc && (
        <div className="w-full max-w-md text-center animate-fade-in">
          <img src={imgSrc} alt="Review" className="w-full h-[50vh] object-cover rounded-3xl mb-6 border-4 border-slate-700" />
          <div className="flex gap-4">
            <Button variant="secondary" onClick={startCamera} className="flex-1"><RefreshCw size={18} /> Retake</Button>
            <Button onClick={submitVerification} disabled={loading} className="flex-1">
              {loading ? "Verifying..." : "Submit"}
            </Button>
          </div>
        </div>
      )}

      {step === 'success' && (
        <div className="text-center animate-fade-in">
           <div className="w-24 h-24 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6 text-white shadow-lg">
             <Check size={48} strokeWidth={3} />
           </div>
           <h2 className="text-3xl font-bold">You're Verified!</h2>
           <p className="text-slate-400 mt-2">Redirecting...</p>
        </div>
      )}
    </div>
  );
};

const SeedPage = () => {
  const [status, setStatus] = useState<string[]>([]);
  const { signup, logout } = useAuth();

  const runSeed = async () => {
    setStatus(['Starting seeder...']);
    
    // Create 12 users
    const MOCK_DATA = [
      { name: 'Aarya', age: 24, city: 'Mumbai', interests: ['Art', 'Music', 'Travel'], pronouns: 'she/her', photos: [SAFE_FEMALE_PHOTOS[0]] },
      { name: 'Bianca', age: 28, city: 'Delhi', interests: ['Tech', 'Yoga', 'Coffee'], pronouns: 'she/they', photos: [SAFE_FEMALE_PHOTOS[1]] },
      { name: 'Charlie', age: 26, city: 'Bangalore', interests: ['Gaming', 'Anime', 'Cats'], pronouns: 'they/them', photos: [SAFE_FEMALE_PHOTOS[2]] },
      { name: 'Diya', age: 23, city: 'Pune', interests: ['Dancing', 'Fashion', 'Photography'], pronouns: 'she/her', photos: [SAFE_FEMALE_PHOTOS[3]] },
      { name: 'Eva', age: 29, city: 'Goa', interests: ['Surfing', 'Nature', 'Reading'], pronouns: 'she/her', photos: [SAFE_FEMALE_PHOTOS[4]] },
      { name: 'Fatima', age: 25, city: 'Hyderabad', interests: ['Food', 'Cooking', 'Music'], pronouns: 'she/her', photos: [SAFE_FEMALE_PHOTOS[5]] },
      { name: 'Grace', age: 27, city: 'Chennai', interests: ['Movies', 'Theater', 'Art'], pronouns: 'she/they', photos: [SAFE_FEMALE_PHOTOS[6]] },
      { name: 'Hana', age: 22, city: 'Kolkata', interests: ['Poetry', 'Writing', 'Tea'], pronouns: 'they/she', photos: [SAFE_FEMALE_PHOTOS[7]] },
      { name: 'Isha', age: 30, city: 'Jaipur', interests: ['History', 'Travel', 'Architecture'], pronouns: 'she/her', photos: [SAFE_FEMALE_PHOTOS[8]] },
      { name: 'Jasmine', age: 24, city: 'Kerala', interests: ['Nature', 'Hiking', 'Yoga'], pronouns: 'she/her', photos: [SAFE_FEMALE_PHOTOS[9]] },
      { name: 'Kavya', age: 26, city: 'Bangalore', interests: ['Startups', 'Tech', 'Design'], pronouns: 'she/her', photos: [SAFE_FEMALE_PHOTOS[10]] },
      { name: 'Leah', age: 25, city: 'Mumbai', interests: ['Fitness', 'Running', 'Health'], pronouns: 'she/they', photos: [SAFE_FEMALE_PHOTOS[11]] },
    ];

    for (const [i, p] of MOCK_DATA.entries()) {
      try {
        const email = `testuser${i + 100}@lunalove.com`;
        const password = 'password123';
        
        setStatus(prev => [...prev, `Creating ${p.name} (${email})...`]);
        
        // 1. Sign Up
        await api.auth.signUp(email, password);
        
        // 2. Wait for session to establish (mock or real)
        const user = await api.auth.getSession();
        
        if (user) {
          // 3. Create Profile
          await api.db.updateProfile({
            userId: user.id,
            ...p,
            bio: `Hi, I'm ${p.name}! I love ${p.interests.join(', ')}.`,
            isVerified: Math.random() > 0.5
          } as Profile);
          setStatus(prev => [...prev, `✅ Profile for ${p.name} created.`]);
          
          // 4. Logout to clear session for next
          await api.auth.signOut();
        } else {
            setStatus(prev => [...prev, `❌ Failed to get session for ${p.name}`]);
        }

      } catch (e: any) {
        setStatus(prev => [...prev, `❌ Error: ${e.message}`]);
      }
    }
    setStatus(prev => [...prev, 'DONE!']);
  };

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Database Seeder</h1>
      <p className="mb-4 text-slate-500">Creates 12 dummy users. Check console/logs.</p>
      <Button onClick={runSeed}>Run Database Seeder</Button>
      <div className="mt-6 bg-slate-900 text-green-400 p-4 rounded-xl font-mono text-sm h-64 overflow-y-auto">
        {status.map((s, i) => <div key={i}>{s}</div>)}
      </div>
    </div>
  );
};

// --- Main App & Routing ---

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, profile, loading } = useAuth();
  const location = useLocation();

  if (loading) return <div className="min-h-screen flex items-center justify-center text-luna-500">Loading...</div>;
  
  if (!user) {
    return <Navigate to="/auth?mode=login" state={{ from: location }} replace />;
  }

  // If user is logged in but hasn't completed onboarding, force them there
  // Unless they are currently ON the onboarding page
  if (!profile && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
};

const App = () => {
  return (
    <HashRouter>
      <AuthProvider>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          
          <Route path="/onboarding" element={
            <ProtectedRoute>
              <OnboardingPage />
            </ProtectedRoute>
          } />
          
          <Route path="/feed" element={
            <ProtectedRoute>
              <FeedPage />
            </ProtectedRoute>
          } />

          <Route path="/matches" element={
            <ProtectedRoute>
              <MatchesPage />
            </ProtectedRoute>
          } />

          <Route path="/chat/:matchId" element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          } />

          <Route path="/profile" element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          } />
          
          <Route path="/edit-profile" element={
            <ProtectedRoute>
              <EditProfilePage />
            </ProtectedRoute>
          } />

          <Route path="/settings" element={
            <ProtectedRoute>
              <SettingsPage />
            </ProtectedRoute>
          } />

          <Route path="/verify" element={
            <ProtectedRoute>
              <VerificationPage />
            </ProtectedRoute>
          } />

           <Route path="/seed" element={<SeedPage />} />

        </Routes>
      </AuthProvider>
    </HashRouter>
  );
};

export default App;