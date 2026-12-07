import { MomentsLogo } from "../components/ui/MomentsLogo";
import { signInWithPopup } from "firebase/auth";
import { auth, googleProvider } from "../lib/firebase";
import { useAuth } from "../contexts/AuthContext";
import { Navigate, useNavigate } from "react-router";
import {
  BookOpen,
  Mic,
  Brain,
  Clock,
  Calendar,
  Palette,
  Sparkles,
  Lock,
  Star,
} from "lucide-react";
import React, { useState } from "react";

export default function Landing() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F7] dark:bg-[#1A1A1A] dark:bg-[#1A1A1A] flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center">
          <BookOpen className="w-8 h-8 text-stone-300 dark:text-stone-700 mb-4" />
          <div className="h-4 w-32 bg-stone-200 dark:bg-stone-800 rounded"></div>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      navigate("/dashboard");
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Failed to sign in");
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] dark:bg-[#1A1A1A] dark:bg-[#1A1A1A] font-sans selection:bg-stone-200 dark:selection:bg-stone-800">
      <div className="max-w-7xl mx-auto px-6 py-12 md:py-20 lg:py-24">
        {/* Navigation / Header */}
        <nav className="flex items-center justify-between mb-20 lg:mb-32">
          <MomentsLogo variant="full" className="h-10" />
        </nav>

        {/* Hero Section */}
        <main className="grid lg:grid-cols-2 gap-16 lg:gap-24 items-center mb-32">
          <div className="max-w-2xl">
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-serif text-stone-900 dark:text-stone-100 leading-[1.1] tracking-tight mb-6">
              Your life happens in moments. <br />
              <span className="text-stone-500 dark:text-stone-400 dark:text-stone-500 dark:text-stone-400 dark:text-stone-500">
                Give them somewhere to stay.
              </span>
            </h1>

            <p className="text-lg md:text-xl text-stone-600 dark:text-stone-300 dark:text-stone-300 mb-10 leading-relaxed font-light">
              A personal journal that lets you write, speak, remember, reflect
              and turn meaningful moments into something worth keeping.
            </p>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <button
                onClick={handleSignIn}
                className="w-full sm:w-auto bg-stone-900 dark:bg-stone-800 text-white dark:text-stone-100 py-4 px-8 rounded-full flex items-center justify-center gap-3 hover:bg-stone-800 dark:hover:bg-stone-700 transition-colors shadow-sm"
              >
                <svg
                  className="w-5 h-5 bg-white dark:bg-[#262626] rounded-full p-0.5"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                <span className="font-medium text-base">
                  Sign in with Google
                </span>
              </button>
            </div>

            {error && (
              <div className="mt-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-100 dark:border-red-900/50 text-red-700 dark:text-red-400 rounded-xl text-sm inline-block">
                {error}
              </div>
            )}
          </div>

          {/* Product Story Composition */}
          <div className="relative w-full aspect-square md:aspect-[4/3] lg:aspect-square bg-transparent rounded-3xl overflow-visible flex items-center justify-center p-4 sm:p-8">
            
            {/* Main Journal Entry Card */}
            <div className="relative w-full max-w-sm bg-white dark:bg-[#262626] rounded-2xl shadow-xl shadow-stone-200/50 dark:shadow-black/50 border border-stone-200 dark:border-stone-800 p-6 z-10 flex flex-col">
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-stone-100 dark:border-stone-800">
                <div className="text-stone-400 dark:text-stone-500 text-[10px] sm:text-xs uppercase tracking-widest font-semibold">Sep 6, 2026</div>
                <div className="bg-[#D4AF37]/10 text-[#D4AF37] px-2 py-1 rounded text-[10px] sm:text-xs font-medium flex items-center gap-1">
                  <Star className="w-3 h-3 fill-current" /> Priority
                </div>
              </div>
              <h3 className="font-serif text-xl md:text-2xl text-stone-900 dark:text-stone-100 mb-4 leading-snug">A quiet morning by the lake</h3>
              <p className="text-stone-600 dark:text-stone-300 leading-relaxed text-sm md:text-base font-light mb-6">
                The water was perfectly still today. I sat with my coffee and just watched the mist clear. It's rare to feel this kind of quiet. I want to remember this exact feeling.
              </p>
              <div className="mt-auto pt-4 border-t border-stone-100 dark:border-stone-800 flex items-center gap-2">
                <div className="h-6 w-6 bg-stone-100 dark:bg-stone-800 rounded-full flex items-center justify-center text-stone-400 dark:text-stone-500">
                  <Sparkles className="w-3 h-3" />
                </div>
                <div className="text-xs text-stone-400 dark:text-stone-500 font-medium">AI Insights available</div>
              </div>
            </div>

            {/* Magic Capture Floating Card */}
            <div className="absolute top-0 sm:top-4 -right-2 sm:-right-6 md:-right-8 bg-white dark:bg-[#262626] rounded-xl shadow-lg shadow-stone-200/40 dark:shadow-black/40 border border-stone-200 dark:border-stone-700 p-3 z-20 flex items-center gap-3 w-48 sm:w-56 transform rotate-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-stone-900 dark:bg-stone-100 rounded-full flex items-center justify-center text-white dark:text-stone-900 flex-shrink-0">
                <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <div className="text-xs sm:text-sm font-medium text-stone-900 dark:text-stone-100 tracking-tight">Magic Capture</div>
                <div className="text-[10px] sm:text-xs text-stone-500 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                  Listening...
                </div>
              </div>
            </div>

            {/* Ask My Past Self Floating Card */}
            <div className="absolute bottom-20 sm:bottom-24 -left-2 sm:-left-6 md:-left-12 bg-white dark:bg-[#262626] rounded-xl shadow-lg shadow-stone-200/40 dark:shadow-black/40 border border-stone-200 dark:border-stone-700 p-3 sm:p-4 z-20 w-56 sm:w-64 transform -rotate-2 hidden sm:block">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-stone-100 dark:bg-stone-800 rounded-full flex items-center justify-center text-stone-700 dark:text-stone-300 flex-shrink-0">
                  <Brain className="w-3 h-3" />
                </div>
                <div className="text-[10px] sm:text-xs font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider">Ask My Past Self</div>
              </div>
              <p className="text-[10px] sm:text-xs text-stone-600 dark:text-stone-400 bg-stone-50 dark:bg-stone-900/50 p-2 sm:p-2.5 rounded-lg border border-stone-100 dark:border-stone-800 leading-relaxed">
                Based on your entries, you always feel most energized after morning walks.
              </p>
            </div>

            {/* Memory Lens Floating Card */}
            <div className="absolute -bottom-4 sm:-bottom-8 right-2 sm:right-0 md:-right-4 bg-white dark:bg-[#262626] rounded-xl shadow-lg shadow-stone-200/40 dark:shadow-black/40 border border-stone-200 dark:border-stone-700 p-3 sm:p-4 z-20 w-48 sm:w-56 transform rotate-2 hidden md:block">
              <div className="flex items-center gap-2 mb-2.5">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-stone-100 dark:bg-stone-800 rounded-full flex items-center justify-center text-stone-700 dark:text-stone-300 flex-shrink-0">
                  <Clock className="w-3 h-3" />
                </div>
                <div className="text-[10px] sm:text-xs font-semibold text-stone-900 dark:text-stone-100 uppercase tracking-wider">Memory Lens</div>
              </div>
              <div className="flex flex-wrap gap-1.5 sm:gap-2">
                <span className="text-[9px] sm:text-[10px] bg-stone-100 dark:bg-stone-800 px-2 py-1 rounded-md text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700">Theme: Calm</span>
                <span className="text-[9px] sm:text-[10px] bg-stone-100 dark:bg-stone-800 px-2 py-1 rounded-md text-stone-600 dark:text-stone-300 border border-stone-200 dark:border-stone-700">Tone: Reflective</span>
              </div>
            </div>
          </div>
        </main>

        {/* Product Journey */}
        <div className="flex flex-wrap justify-center gap-4 text-xs font-semibold tracking-widest text-stone-400 dark:text-stone-500 mb-20 uppercase">
          <span>Write</span>
          <span className="text-stone-300">&rarr;</span>
          <span>Capture</span>
          <span className="text-stone-300">&rarr;</span>
          <span>Remember</span>
          <span className="text-stone-300">&rarr;</span>
          <span>Reflect</span>
          <span className="text-stone-300">&rarr;</span>
          <span>Create</span>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8 mb-32">
          <FeatureCard
            icon={<BookOpen className="w-5 h-5" />}
            title="Rich Journal"
            desc="A beautiful editorial space to write, format, and attach your memories securely."
          />
          <FeatureCard
            icon={<Mic className="w-5 h-5" />}
            title="Magic Capture"
            desc="Just talk. Gemini transcribes your thoughts and drafts a clean entry with reflection prompts."
          />
          <FeatureCard
            icon={<Brain className="w-5 h-5" />}
            title="Ask My Past Self"
            desc="Consult your own history. Ask questions and get grounded answers based strictly on what you wrote."
          />
          <FeatureCard
            icon={<Clock className="w-5 h-5" />}
            title="Memory Lens"
            desc="Analyze patterns over time. See how your thoughts and focus have shifted."
          />
          <FeatureCard
            icon={<Calendar className="w-5 h-5" />}
            title="Planner"
            desc="Link upcoming events to your journal and keep track of your days seamlessly."
          />
          <FeatureCard
            icon={<Palette className="w-5 h-5" />}
            title="Life Cards"
            desc="Turn meaningful entries into beautiful, customizable share cards without compromising your privacy."
          />
        </div>

        {/* Security Reassurance */}
        <div className="bg-white dark:bg-[#262626] dark:bg-[#262626] border border-stone-200 dark:border-stone-800 dark:border-stone-800 rounded-3xl p-10 md:p-12 text-center max-w-4xl mx-auto mb-20">
          <div className="w-12 h-12 bg-stone-100 dark:bg-stone-800 dark:bg-stone-800 rounded-full flex items-center justify-center mx-auto mb-6">
            <Lock className="w-5 h-5 text-stone-600 dark:text-stone-300 dark:text-stone-400 dark:text-stone-500" />
          </div>
          <h2 className="text-2xl font-serif text-stone-900 dark:text-stone-100 mb-4">
            Your Intelligence, Your Privacy
          </h2>
          <p className="text-stone-600 dark:text-stone-300 dark:text-stone-400 dark:text-stone-500 max-w-2xl mx-auto leading-relaxed">
            Your journal entries belong to you. Gemini acts as an intelligence
            layer on top of your private data, but it does not permanently store
            your voice, nor do your private thoughts train public models. Strict
            Firestore rules keep your data isolated to your account.
          </p>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="bg-white dark:bg-[#262626] dark:bg-[#262626] p-8 rounded-3xl border border-stone-200 dark:border-stone-800 dark:border-stone-800 hover:shadow-lg hover:shadow-stone-200/50 dark:hover:shadow-black/50 transition-all duration-300">
      <div className="w-10 h-10 bg-stone-50 dark:bg-stone-900 dark:bg-stone-800 rounded-xl flex items-center justify-center text-stone-900 dark:text-stone-100 mb-6 border border-stone-100 dark:border-stone-800 dark:border-stone-700">
        {icon}
      </div>
      <h3 className="text-lg font-serif text-stone-900 dark:text-stone-100 mb-3">
        {title}
      </h3>
      <p className="text-stone-600 dark:text-stone-300 dark:text-stone-400 dark:text-stone-500 text-sm leading-relaxed">
        {desc}
      </p>
    </div>
  );
}
