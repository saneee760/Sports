import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { SPORTS } from './data/sports';
import { Sport, ChatMessage, TriviaQuestion, RecommendationRequest, RecommendationResponse } from './types';
import { SportCard, getSportIcon, getCategoryStyles } from './components/SportCard';
import { 
  Trophy, Dribbble, Award, Shield, Activity, Zap, Waves, Compass, Timer, Flame, Crown, Bike, Target,
  Search, Star, SlidersHorizontal, BookOpen, BrainCircuit, Dumbbell, History, HelpCircle, Send, X,
  RotateCcw, Info, Check, Sparkles, ChevronRight, MessageSquare, ArrowRight, ArrowLeft, Calendar
} from 'lucide-react';

interface SavedPlan {
  sportId: string;
  sportName: string;
  level: string;
  plan: {
    overview: string;
    days: { dayName: string; focus: string; drills: string[] }[];
    tips: string[];
  };
  savedAt: string;
}

export default function App() {
  // Navigation State
  const [activeTab, setActiveTab] = useState<'explore' | 'matcher' | 'arena'>('explore');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [selectedIntensity, setSelectedIntensity] = useState<string>('All');
  const [selectedEnvironment, setSelectedEnvironment] = useState<string>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('All');
  const [showFilters, setShowFilters] = useState(false);

  // Persistence State
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [savedPlans, setSavedPlans] = useState<SavedPlan[]>([]);

  // Selected Sport details overlay
  const [selectedSport, setSelectedSport] = useState<Sport | null>(null);
  const [detailTab, setDetailTab] = useState<'about' | 'trivia' | 'training' | 'coach'>('about');

  // AI Interactive Trivia State
  const [triviaLoading, setTriviaLoading] = useState(false);
  const [triviaQuestions, setTriviaQuestions] = useState<TriviaQuestion[]>([]);
  const [currentTriviaIdx, setCurrentTriviaIdx] = useState(0);
  const [selectedOptionIdx, setSelectedOptionIdx] = useState<number | null>(null);
  const [triviaScore, setTriviaScore] = useState(0);
  const [triviaCompleted, setTriviaCompleted] = useState(false);

  // AI Dynamic Coaching / Training Plan State
  const [trainingLevel, setTrainingLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [trainingLoading, setTrainingLoading] = useState(false);
  const [trainingPlan, setTrainingPlan] = useState<{
    overview: string;
    days: { dayName: string; focus: string; drills: string[] }[];
    tips: string[];
  } | null>(null);

  // AI Live Chat Coach State
  const [chatMessageText, setChatMessageText] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // AI Personalized Recommender Quiz State
  const [matcherStep, setMatcherStep] = useState(0); // 0 = Intro, 1 = Goal, 2 = Size, 3 = Env, 4 = Adrenaline, 5 = Result
  const [quizAnswers, setQuizAnswers] = useState({
    fitnessGoal: 'Cardiovascular Stamina & Endurance',
    groupSize: 'Large Team',
    environment: 'Outdoor Air',
    riskTolerance: 'Standard/Safe & Regulated'
  });
  const [quizLoading, setQuizLoading] = useState(false);
  const [matcherResult, setMatcherResult] = useState<RecommendationResponse | null>(null);

  // Initialize and load local storage persistence
  useEffect(() => {
    const savedBookmarks = localStorage.getItem('sports_bookmarks');
    if (savedBookmarks) {
      try {
        setBookmarkedIds(JSON.parse(savedBookmarks));
      } catch (err) {
        console.error("Failed parsing bookmarks:", err);
      }
    }

    const savedTrainingPlans = localStorage.getItem('sports_saved_plans');
    if (savedTrainingPlans) {
      try {
        setSavedPlans(JSON.parse(savedTrainingPlans));
      } catch (err) {
        console.error("Failed parsing training plans:", err);
      }
    }
  }, []);

  // Sync Bookmarks to Local Storage
  const toggleBookmark = (e: React.MouseEvent, sportId: string) => {
    e.stopPropagation();
    let updated;
    if (bookmarkedIds.includes(sportId)) {
      updated = bookmarkedIds.filter(id => id !== sportId);
    } else {
      updated = [...bookmarkedIds, sportId];
    }
    setBookmarkedIds(updated);
    localStorage.setItem('sports_bookmarks', JSON.stringify(updated));
  };

  // Sync Saved Workout Plans to Local Storage
  const saveTrainingPlanToArena = () => {
    if (!selectedSport || !trainingPlan) return;
    const isAlreadySaved = savedPlans.some(p => p.sportId === selectedSport.id && p.level === trainingLevel);
    if (isAlreadySaved) return;

    const newPlan: SavedPlan = {
      sportId: selectedSport.id,
      sportName: selectedSport.name,
      level: trainingLevel,
      plan: trainingPlan,
      savedAt: new Date().toLocaleDateString()
    };

    const updated = [newPlan, ...savedPlans];
    setSavedPlans(updated);
    localStorage.setItem('sports_saved_plans', JSON.stringify(updated));
  };

  const removeSavedPlan = (sportId: string, level: string) => {
    const updated = savedPlans.filter(p => !(p.sportId === sportId && p.level === level));
    setSavedPlans(updated);
    localStorage.setItem('sports_saved_plans', JSON.stringify(updated));
  };

  // Chat window scrolling
  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, chatLoading]);

  // Clean filters
  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedIntensity('All');
    setSelectedEnvironment('All');
    setSelectedDifficulty('All');
  };

  // Catalog categories with sizes
  const CATEGORIES = useMemo(() => {
    const list = SPORTS.map(s => s.category);
    const unique = Array.from(new Set(list));
    return ['All', ...unique];
  }, []);

  // Filtered Sports Grid calculation
  const filteredSports = useMemo(() => {
    return SPORTS.filter(sport => {
      const matchSearch = sport.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          sport.tag.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          sport.rules.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory = selectedCategory === 'All' || sport.category === selectedCategory;
      const matchIntensity = selectedIntensity === 'All' || sport.intensity === selectedIntensity;
      const matchEnvironment = selectedEnvironment === 'All' || sport.environment === selectedEnvironment;
      const matchDifficulty = selectedDifficulty === 'All' || sport.difficulty === selectedDifficulty;

      return matchSearch && matchCategory && matchIntensity && matchEnvironment && matchDifficulty;
    });
  }, [searchQuery, selectedCategory, selectedIntensity, selectedEnvironment, selectedDifficulty]);

  // Handle sport detail setup & lazy AI initialization
  const handleSelectSport = (sport: Sport) => {
    setSelectedSport(sport);
    setDetailTab('about');
    
    // Clear dynamic AI tab states
    setTriviaQuestions([]);
    setTriviaCompleted(false);
    setSelectedOptionIdx(null);
    setTrainingPlan(null);
    setChatMessages([
      {
        id: 'initial',
        sender: 'ai',
        text: `Hey there! I'm your Sport Academy Expert Guide for **${sport.name}**. I can configure specialized drill routines, test your sports knowledge with trivia, or answer any technical questions you have about gear and tactics! What are you looking to master today?`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  // AI Interactive Trivia generator call
  const generateTriviaForSelectedSport = async () => {
    if (!selectedSport) return;
    setTriviaLoading(true);
    setTriviaQuestions([]);
    setTriviaCompleted(false);
    setCurrentTriviaIdx(0);
    setSelectedOptionIdx(null);

    try {
      const response = await fetch('/api/generate-trivia', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sportName: selectedSport.name })
      });
      const data = await response.json();
      if (data.questions && data.questions.length > 0) {
        setTriviaQuestions(data.questions);
      } else {
        throw new Error("No trivia questions received");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTriviaLoading(false);
    }
  };

  // AI Training Schedule generator call
  const generateTrainingPlanForSelectedSport = async () => {
    if (!selectedSport) return;
    setTrainingLoading(true);
    setTrainingPlan(null);

    try {
      const response = await fetch('/api/generate-training-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sportName: selectedSport.name, level: trainingLevel })
      });
      const data = await response.json();
      if (data.overview) {
        setTrainingPlan(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTrainingLoading(false);
    }
  };

  // Direct Coach live chat call
  const handleSendCoachMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessageText.trim() || !selectedSport) return;

    const userMsg: ChatMessage = {
      id: Math.random().toString(),
      sender: 'user',
      text: chatMessageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, userMsg]);
    const originalQuery = chatMessageText;
    setChatMessageText('');
    setChatLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sportName: selectedSport.name,
          message: originalQuery,
          chatHistory: chatMessages.slice(-5) // Send last 5 chats context
        })
      });
      const data = await response.json();
      setChatMessages(prev => [...prev, {
        id: Math.random().toString(),
        sender: 'ai',
        text: data.text || "I apologize, but I had trouble processing your query. Could you please rephrase?",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }]);
    } catch (err) {
      console.error(err);
    } finally {
      setChatLoading(false);
    }
  };

  // Personalized Matcher submission using AI
  const handleSubmitQuiz = async () => {
    setMatcherStep(5); // Show result loader
    setQuizLoading(true);
    setMatcherResult(null);

    try {
      const response = await fetch('/api/generate-recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(quizAnswers)
      });
      const data = await response.json();
      if (data.recommendedSports) {
        setMatcherResult(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setQuizLoading(false);
    }
  };

  return (
    <div className="min-h-screen text-slate-100 pb-16 relative">
      {/* Dynamic atmospheric background overlay */}
      <div className="absolute top-0 inset-x-0 h-[400px] bg-gradient-to-b from-slate-900/60 to-transparent pointer-events-none -z-10"></div>

      {/* --- ELITE EDITORIAL HEADER NAVIGATION --- */}
      <nav id="app-nav" className="sticky top-0 bg-[#050505]/90 backdrop-blur-md border-b border-white/10 z-40 px-4 py-4">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-4">
          
          {/* App Branding - Editorial Style */}
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-[#F43F5E] rounded-xl flex items-center justify-center font-black text-2xl text-white shadow-xl shadow-[#F43F5E]/10 skew-x-[-6deg] transition-transform duration-300 hover:skew-x-[0deg]">
              S.
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-bold tracking-[0.3em] uppercase text-[#F43F5E]">SPORTIQ COMPANION</span>
                <span className="text-[9px] font-mono bg-[#F43F5E]/10 text-[#F43F5E] px-1.5 py-0.2 rounded border border-[#F43F5E]/20">PRO v2.5</span>
              </div>
              <h1 className="text-lg md:text-xl font-bold tracking-[0.15em] uppercase text-white/60">
                SPORTIQ / <span className="text-white font-black">ENCYCLOPEDIA</span>
              </h1>
            </div>
          </div>

          {/* Navigation Tab selection - Editorial Minimalist Style */}
          <div className="flex items-center gap-1 bg-[#0a0a0a] p-1.5 rounded-xl border border-white/10">
            <button
              id="tab-btn-explore"
              onClick={() => { setActiveTab('explore'); setSelectedSport(null); }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs uppercase font-extrabold tracking-widest transition-all ${
                activeTab === 'explore'
                  ? 'bg-[#F43F5E] text-white shadow-lg shadow-[#F43F5E]/20'
                  : 'text-white/40 hover:text-white hover:bg-white/5'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Explore Guide</span>
            </button>
            <button
              id="tab-btn-matcher"
              onClick={() => { setActiveTab('matcher'); setSelectedSport(null); }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs uppercase font-extrabold tracking-widest transition-all ${
                activeTab === 'matcher'
                  ? 'bg-[#F43F5E] text-white shadow-lg shadow-[#F43F5E]/20'
                  : 'text-white/40 hover:text-white hover:bg-white/5'
              }`}
            >
              <BrainCircuit className="w-3.5 h-3.5" />
              <span>AI Matcher</span>
            </button>
            <button
              id="tab-btn-arena"
              onClick={() => { setActiveTab('arena'); setSelectedSport(null); }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-xs uppercase font-extrabold tracking-widest transition-all ${
                activeTab === 'arena'
                  ? 'bg-[#F43F5E] text-white shadow-lg shadow-[#F43F5E]/20'
                  : 'text-white/40 hover:text-white hover:bg-white/5'
              }`}
            >
              <Star className="w-3.5 h-3.5" />
              <span>My Arena</span>
              {bookmarkedIds.length > 0 && (
                <span className="bg-white text-black text-[9px] px-1.5 py-0.5 rounded font-black tracking-normal ml-0.5">
                  {bookmarkedIds.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* --- MAIN PAGE CONTENT WRAPPER --- */}
      <main className="max-w-7xl mx-auto px-4 py-6 md:py-8 min-h-[70vh]">
        
        {/* ======================================= */}
        {/* 1. EXPLORE CATALOG CAPABILITIES TAB */}
        {/* ======================================= */}
        {activeTab === 'explore' && !selectedSport && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Quick Hero banner - Editorial Style */}
            <div className="relative rounded-3xl bg-[#0a0a0a] border border-white/10 p-6 md:p-10 overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl">
              <div className="absolute inset-0 bg-radial-gradient from-[#F43F5E]/10 via-transparent to-transparent pointer-events-none"></div>
              <div className="space-y-3 max-w-xl z-10">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#F43F5E]/10 border border-[#F43F5E]/20 text-xs text-[#F43F5E] font-mono font-bold tracking-wider uppercase">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                  <span>Mastery Library</span>
                </div>
                <h2 className="text-3xl md:text-5xl font-black text-white italic uppercase leading-none tracking-tighter skew-x-[-4deg]">
                  THE SCIENCE & SPIRIT OF <span className="text-[#F43F5E]">50 GLOBAL SPORTS</span>
                </h2>
                <p className="text-sm text-white/60 leading-relaxed font-sans">
                  Browse our meticulously curated encyclopedia of athletic endeavors. Analyze rules, strategic context, player counts, active terrains, and required gear. Engage the dynamic AI to query guides or test knowledge!
                </p>
              </div>
              
              <div className="flex flex-wrap gap-2.5 items-center justify-center max-w-[340px] z-10">
                <div className="bg-[#050505] border border-white/10 p-4 rounded-xl text-center flex-1">
                  <div className="text-2xl font-black text-[#F43F5E] italic skew-x-[-4deg]">50</div>
                  <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest leading-none pt-1">Total Sports</div>
                </div>
                <div className="bg-[#050505] border border-white/10 p-4 rounded-xl text-center flex-1">
                  <div className="text-2xl font-black text-white italic skew-x-[-4deg]">6</div>
                  <div className="text-[10px] font-mono text-white/40 uppercase tracking-widest leading-none pt-1">Categories</div>
                </div>
                <div className="bg-[#050505] border border-white/10 p-4 rounded-xl text-center w-full flex items-center justify-center gap-2">
                  <Zap className="w-4 h-4 text-[#F43F5E]" />
                  <span className="text-xs uppercase font-extrabold tracking-widest text-[#F43F5E] text-[10px]">AI Coach & Trivia Enabled</span>
                </div>
              </div>
            </div>

            {/* SEARCH, CATEGORIES & EXTENDED FILTERS GROUP */}
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center gap-3">
                
                {/* Real-time search */}
                <div className="relative flex-1">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-white/40" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search name, rules, tactical history, or gears..."
                    className="w-full bg-[#0a0a0a] border border-white/10 rounded-xl py-3 pl-11 pr-4 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-[#F43F5E] focus:ring-1 focus:ring-[#F43F5E] transition-all font-sans"
                  />
                  {searchQuery && (
                    <button 
                      onClick={() => setSearchQuery('')}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-white/10 text-white/40 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filters Drawer Toggle */}
                <button
                  id="toggle-filters-btn"
                  onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center justify-center gap-2 border px-4 py-3 rounded-xl text-xs uppercase tracking-widest font-extrabold transition-all duration-200 ${
                    showFilters || selectedIntensity !== 'All' || selectedEnvironment !== 'All' || selectedDifficulty !== 'All'
                      ? 'bg-[#F43F5E]/10 border-[#F43F5E] text-white' 
                      : 'border-white/10 text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Interactive Layout Filters</span>
                </button>
              </div>

              {/* Advanced Filter drawer */}
              <AnimatePresence>
                {showFilters && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
                      
                      {/* Intensity Select */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono text-white/40 uppercase tracking-widest font-bold">Stamina Intensity</label>
                        <select
                          value={selectedIntensity}
                          onChange={(e) => setSelectedIntensity(e.target.value)}
                          className="w-full bg-[#050505] border border-white/10 text-sm py-2 px-3 rounded-lg text-white focus:outline-none focus:border-[#F43F5E]"
                        >
                          <option value="All">All Intensities</option>
                          <option value="High">High Pace (Explosive / Cardio)</option>
                          <option value="Medium">Medium Pace (Strategic/Sustained)</option>
                          <option value="Low">Low Pace (Precision/Stillness)</option>
                        </select>
                      </div>

                      {/* Environment Select */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono text-white/40 uppercase tracking-widest font-bold">Active Terrain</label>
                        <select
                          value={selectedEnvironment}
                          onChange={(e) => setSelectedEnvironment(e.target.value)}
                          className="w-full bg-[#050505] border border-white/10 text-sm py-2 px-3 rounded-lg text-white focus:outline-none focus:border-[#F43F5E]"
                        >
                          <option value="All">All Terrains</option>
                          <option value="Indoor">Indoor Arenas</option>
                          <option value="Outdoor">Outdoor Fields</option>
                          <option value="Water">In/On Water</option>
                          <option value="Snow">Snow/Ice</option>
                          <option value="Any">Flexible (Anywhere)</option>
                        </select>
                      </div>

                      {/* Difficulty Select */}
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-mono text-white/40 uppercase tracking-widest font-bold">Required Entry Skill</label>
                        <select
                          value={selectedDifficulty}
                          onChange={(e) => setSelectedDifficulty(e.target.value)}
                          className="w-full bg-[#050505] border border-white/10 text-sm py-2 px-3 rounded-lg text-white focus:outline-none focus:border-[#F43F5E]"
                        >
                          <option value="All">All Skill Levels</option>
                          <option value="Beginner">Beginner Friendly (Low curve)</option>
                          <option value="Intermediate">Intermediate (Paced training)</option>
                          <option value="Advanced">Advanced Mastery (Tactical/Speed)</option>
                        </select>
                      </div>

                      <div className="sm:col-span-3 flex justify-end gap-2 pt-2 border-t border-white/5">
                        <button
                          onClick={resetFilters}
                          className="text-[10px] text-white hover:text-[#F43F5E] px-3 py-1 font-mono uppercase bg-[#050505] border border-white/10 rounded-md transition-all duration-150"
                        >
                          Reset Filters
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* horizontal scrolling/flex category chips */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full no-scrollbar">
                {CATEGORIES.map((cat) => {
                  const numForCat = cat === 'All' ? SPORTS.length : SPORTS.filter(s => s.category === cat).length;
                  return (
                    <button
                      key={cat}
                      id={`cat-chip-${cat.replace(/\s+/g, '-').toLowerCase()}`}
                      onClick={() => setSelectedCategory(cat)}
                      className={`whitespace-nowrap px-4 py-2.5 text-[10px] uppercase font-bold tracking-wider rounded-full border transition-all flex items-center gap-1.5 ${
                        selectedCategory === cat
                          ? 'bg-[#F43F5E] border-[#F43F5E] text-white shadow-lg shadow-[#F43F5E]/20'
                          : 'bg-white/5 border-white/10 hover:bg-white/10 text-white/70 hover:text-white'
                      }`}
                    >
                      {cat === 'All' && <Activity className="w-3 h-3" />}
                      <span>{cat}</span>
                      <span className={`text-[9px] px-1.5 py-0.2 rounded-full ${
                        selectedCategory === cat ? 'bg-black/40 text-[#F43F5E] font-black' : 'bg-black/60 text-white/40 font-bold'
                      }`}>
                        {numForCat}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* --- SPORTS LIST GRID --- */}
            <AnimatePresence mode="popLayout">
              {filteredSports.length > 0 ? (
                <div id="sports-grid" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredSports.map((sport) => (
                    <SportCard
                      key={sport.id}
                      sport={sport}
                      onSelect={handleSelectSport}
                      isBookmarked={bookmarkedIds.includes(sport.id)}
                      onToggleBookmark={toggleBookmark}
                    />
                  ))}
                </div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-12 text-center max-w-xl mx-auto space-y-4"
                >
                  <SlidersHorizontal className="w-12 h-12 text-white/20 mx-auto" />
                  <h3 className="text-lg font-bold text-white uppercase tracking-widest font-sans">No Matching Sports Found</h3>
                  <p className="text-sm text-white/60">
                    We couldn't find any sports matches for your active filter selections. Try clearing your search query or modifying filters!
                  </p>
                  <button
                    onClick={resetFilters}
                    className="bg-[#F43F5E] text-white px-5 py-2.5 rounded-xl text-xs uppercase font-extrabold tracking-widest hover:scale-105 transition-all"
                  >
                    Reset Grid Compendium
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* ======================================= */}
        {/* 2. IMMERSIVE SPORT DETAIL VIEWER */}
        {/* ======================================= */}
        {selectedSport && (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            {/* Breakcrumb line */}
            <div className="flex items-center gap-2 overflow-x-auto text-[10px] uppercase tracking-[0.2em] text-white/40 font-mono">
              <span className="cursor-pointer hover:text-white" onClick={() => setSelectedSport(null)}>SPORTIQ</span>
              <ChevronRight className="w-3 h-3 text-white/20" />
              <span>{selectedSport.category}</span>
              <ChevronRight className="w-3 h-3 text-white/20" />
              <span className="text-[#F43F5E] font-black">{selectedSport.name}</span>
            </div>

            {/* Splendid Grid Detail Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* LEFT COLUMN: VECTORED ILLUSTRATION CARD & BASIC METRICS */}
              <div className="lg:col-span-5 space-y-6">
                
                {/* Dynamically styled procedural canvas illustration */}
                <div className="relative rounded-3xl bg-[#0a0a0a] border border-white/10 p-6 overflow-hidden shadow-2xl">
                  {/* Category based gradient top border - Editorial style */}
                  <div className={`absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r ${
                    selectedSport.category.includes('Team') ? 'from-[#F43F5E] to-purple-600' :
                    selectedSport.category.includes('Racket') ? 'from-emerald-400 to-teal-600' :
                    selectedSport.category.includes('Athletics') ? 'from-amber-400 to-[#F43F5E]' :
                    selectedSport.category.includes('Extreme') ? 'from-orange-400 to-[#F43F5E]' :
                    selectedSport.category.includes('Combat') ? 'from-purple-400 to-[#F43F5E]' :
                    'from-[#F43F5E] to-cyan-500'
                  }`}></div>

                  {/* Sport card vector representation */}
                  <div className={`relative w-full h-48 rounded-2xl overflow-hidden flex items-center justify-center bg-gradient-to-tr ${getCategoryStyles(selectedSport.category).bgGradient} ${getCategoryStyles(selectedSport.category).borderColor}`}>
                    <div className="absolute inset-0 bg-black/40 mix-blend-overlay"></div>
                    <motion.div
                      animate={{ y: [-4, 4, -4] }}
                      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                      className="p-6 rounded-full bg-[#050505] border border-white/10 shadow-xl text-[#F43F5E]"
                    >
                      {getSportIcon(selectedSport.icon, "w-14 h-14")}
                    </motion.div>
                  </div>

                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/40">Official Profile</span>
                      <button
                        onClick={(e) => toggleBookmark(e, selectedSport.id)}
                        className={`text-[9px] uppercase tracking-wider font-extrabold px-3 py-1.5 rounded-full border flex items-center gap-1.5 transition-all ${
                          bookmarkedIds.includes(selectedSport.id)
                            ? 'bg-[#F43F5E]/15 border-[#F43F5E] text-[#F43F5E]'
                            : 'border-white/10 text-white/50 hover:text-white'
                        }`}
                      >
                        <Star className="w-3 h-3 fill-current" />
                        <span>{bookmarkedIds.includes(selectedSport.id) ? 'Bookmarked' : 'Add to Arena'}</span>
                      </button>
                    </div>
                    <h2 className="text-3xl font-black text-white uppercase tracking-tight skew-x-[-3deg] italic font-sans">{selectedSport.name}</h2>
                    <p className="text-sm font-medium text-[#F43F5E] font-sans italic">{selectedSport.tag}</p>
                  </div>
                </div>

                {/* FAST FACT CAPSULES */}
                <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 space-y-4 shadow-xl">
                  <h3 className="text-[10px] font-mono uppercase tracking-[0.25em] text-white/40 font-bold border-b border-white/5 pb-2">
                    Fast Match Diagnostics
                  </h3>
                  
                  <div className="grid grid-cols-2 gap-3.5 font-mono text-xs">
                    <div className="bg-[#050505] p-3 rounded-xl border border-white/5">
                      <span className="text-white/40 text-[9px] tracking-wider block uppercase mb-1">PLAYERS BOUNDS</span>
                      <span className="text-white font-extrabold">{selectedSport.players}</span>
                    </div>
                    <div className="bg-[#050505] p-3 rounded-xl border border-white/5">
                      <span className="text-white/40 text-[9px] tracking-wider block uppercase mb-1">ACTIVE TERRAIN</span>
                      <span className="text-white font-extrabold uppercase">{selectedSport.environment}</span>
                    </div>
                    <div className="bg-[#050505] p-3 rounded-xl border border-white/5">
                      <span className="text-white/40 text-[9px] tracking-wider block uppercase mb-1">PACE INTENSITY</span>
                      <span className={`font-extrabold uppercase ${
                        selectedSport.intensity === 'High' ? 'text-[#F43F5E]' :
                        selectedSport.intensity === 'Medium' ? 'text-amber-400' : 'text-emerald-400'
                      }`}>{selectedSport.intensity}</span>
                    </div>
                    <div className="bg-[#050505] p-3 rounded-xl border border-white/5">
                      <span className="text-white/40 text-[9px] tracking-wider block uppercase mb-1">MATCH DIALECT</span>
                      <span className="text-white font-extrabold">{selectedSport.playersType}</span>
                    </div>
                  </div>

                  {/* EQUIPMENT COMPONENT */}
                  <div className="space-y-2 pt-2">
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/40 font-bold block">Core Equipment Gears</span>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedSport.equipment.map((eq, i) => (
                        <span key={i} className="px-2.5 py-1 text-[10px] uppercase font-bold tracking-wider rounded bg-[#050505] border border-white/5 font-mono text-white/70">
                          {eq}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* POPULAR LEAGUES */}
                  <div className="space-y-2 pt-2">
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/40 font-bold block">Hot Spots & Leagues</span>
                    <p className="text-xs text-white/60 leading-relaxed bg-[#050505] p-3.5 rounded-xl border border-white/5">
                      {selectedSport.leagues}
                    </p>
                  </div>
                </div>

                {/* BACK BUTTON TO EXPEDITIOUSLY RETURN */}
                <button
                  onClick={() => setSelectedSport(null)}
                  className="w-full bg-[#0a0a0a] border border-white/10 text-white/80 hover:text-white rounded-2xl py-3 text-xs uppercase tracking-widest font-extrabold hover:bg-white/5 transition-all shadow-md flex items-center justify-center gap-2"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Return to Compendium Library</span>
                </button>
              </div>

              {/* RIGHT COLUMN: DETAILED ANALYSIS COMPONENT TABS (HISTORY, TRIVIA BOARD, WORKOUT, COACH) */}
              <div className="lg:col-span-7 space-y-6">
                
                {/* Secondary navigation tabs inside Sport frame */}
                <div className="flex items-center gap-1.5 border-b border-white/10 pb-px">
                  <button
                    onClick={() => setDetailTab('about')}
                    className={`pb-3 px-3 relative text-xs uppercase tracking-wider font-extrabold transition-all duration-150 ${
                      detailTab === 'about' ? 'text-[#F43F5E]' : 'text-white/40 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <History className="w-4 h-4" />
                      <span>History & Guide</span>
                    </div>
                    {detailTab === 'about' && (
                      <motion.div layoutId="detail-tab-bar" className="absolute bottom-0 inset-x-0 h-0.5 bg-[#F43F5E]"></motion.div>
                    )}
                  </button>

                  <button
                    onClick={() => { setDetailTab('trivia'); if (triviaQuestions.length === 0) generateTriviaForSelectedSport(); }}
                    className={`pb-3 px-3 relative text-xs uppercase tracking-wider font-extrabold transition-all duration-150 ${
                      detailTab === 'trivia' ? 'text-[#F43F5E]' : 'text-white/40 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <HelpCircle className="w-4 h-4" />
                      <span>Trivia Board</span>
                    </div>
                    {detailTab === 'trivia' && (
                      <motion.div layoutId="detail-tab-bar" className="absolute bottom-0 inset-x-0 h-0.5 bg-[#F43F5E]"></motion.div>
                    )}
                  </button>

                  <button
                    onClick={() => { setDetailTab('training'); if (!trainingPlan) generateTrainingPlanForSelectedSport(); }}
                    className={`pb-3 px-3 relative text-xs uppercase tracking-wider font-extrabold transition-all duration-150 ${
                      detailTab === 'training' ? 'text-[#F43F5E]' : 'text-white/40 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Dumbbell className="w-4 h-4" />
                      <span>AI Drills</span>
                    </div>
                    {detailTab === 'training' && (
                      <motion.div layoutId="detail-tab-bar" className="absolute bottom-0 inset-x-0 h-0.5 bg-[#F43F5E]"></motion.div>
                    )}
                  </button>

                  <button
                    onClick={() => setDetailTab('coach')}
                    className={`pb-3 px-3 relative text-xs uppercase tracking-wider font-extrabold transition-all duration-150 ${
                      detailTab === 'coach' ? 'text-[#F43F5E]' : 'text-white/40 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <MessageSquare className="w-4 h-4" />
                      <span>Ask Coach</span>
                    </div>
                    {detailTab === 'coach' && (
                      <motion.div layoutId="detail-tab-bar" className="absolute bottom-0 inset-x-0 h-0.5 bg-[#F43F5E]"></motion.div>
                    )}
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  
                  {/* SUB-TAB 1: ENCYCLOPEDIC HISTORY, ORIGIN, AND LAWS */}
                  {detailTab === 'about' && (
                    <motion.div
                      key="about"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="space-y-6"
                    >
                      {/* Detailed Origin and History section */}
                      <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 md:p-8 space-y-4 shadow-xl">
                        <div className="flex items-center gap-3 text-[#F43F5E]">
                          <History className="w-5 h-5 stroke-[2]" />
                          <h3 className="text-lg font-bold text-white uppercase tracking-wider font-sans">Chronicles & Origin History</h3>
                        </div>
                        <p className="text-sm text-white/70 leading-relaxed font-sans font-normal">
                          {selectedSport.history}
                        </p>
                      </div>

                      {/* Decoded Regulations & Rules Section */}
                      <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 md:p-8 space-y-4 shadow-xl">
                        <div className="flex items-center gap-3 text-[#F43F5E]">
                          <BookOpen className="w-5 h-5 stroke-[2]" />
                          <h3 className="text-lg font-bold text-white uppercase tracking-wider font-sans">Core Rules & Gameplay Laws</h3>
                        </div>
                        <p className="text-sm text-white/70 leading-relaxed font-sans">
                          {selectedSport.rules}
                        </p>
                      </div>

                      {/* Fitness and Health benefits section */}
                      <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 md:p-8 space-y-4 shadow-xl">
                        <h4 className="text-[10px] font-mono uppercase tracking-[0.2em] text-white/45 font-bold mb-1">Health & Athletic Performance Benefits</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                          {selectedSport.benefits.map((benefit, i) => (
                            <div key={i} className="flex items-start gap-2.5 bg-[#050505] p-3.5 rounded-xl border border-white/5">
                              <Check className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                              <span className="text-xs text-white/80">{benefit}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* FUN FACTS CALLOUT CAP */}
                      <div className="bg-gradient-to-r from-[#F43F5E]/10 to-purple-950/10 border border-[#F43F5E]/20 rounded-3xl p-6 shadow-md relative overflow-hidden">
                        <div className="absolute right-4 bottom-2 opacity-5 pointer-events-none">
                          <Sparkles className="w-32 h-32 text-[#F43F5E]" />
                        </div>
                        <div className="flex items-start gap-4">
                          <div className="bg-[#F43F5E] text-white p-2.5 rounded-xl mt-1">
                            <Sparkles className="w-5 h-5 font-black stroke-[3]" />
                          </div>
                          <div>
                            <span className="text-[9px] font-mono uppercase tracking-[0.2em] text-[#F43F5E] font-bold block mb-1">Did you know?</span>
                            <p className="text-sm text-white/90 font-medium leading-relaxed italic pr-4">
                              "{selectedSport.funFact}"
                            </p>
                          </div>
                        </div>
                      </div>

                    </motion.div>
                  )}

                  {/* SUB-TAB 2: INTERACTIVE DYNAMIC AI TRIVIA BOARD */}
                  {detailTab === 'trivia' && (
                    <motion.div
                      key="trivia"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 md:p-8 shadow-xl space-y-6"
                    >
                      <div className="flex items-center justify-between border-b border-white/5 pb-4">
                        <div>
                          <h3 className="text-lg font-bold text-white uppercase tracking-wider font-sans">Interactive Knowledge Board</h3>
                          <p className="text-xs text-white/50">Instantly generated custom questionnaire for {selectedSport.name}</p>
                        </div>
                        <button
                          onClick={generateTriviaForSelectedSport}
                          disabled={triviaLoading}
                          className="text-[10px] uppercase tracking-wider font-extrabold bg-[#050505] border border-white/10 hover:border-white/20 text-white/80 hover:text-white px-3.5 py-2 rounded-lg flex items-center gap-1.5 disabled:opacity-50 transition"
                        >
                          <RotateCcw className={`w-3.5 h-3.5 ${triviaLoading ? 'animate-spin' : ''}`} />
                          <span>Generate New Match</span>
                        </button>
                      </div>

                      {triviaLoading && (
                        <div className="py-20 text-center space-y-4">
                          <div className="inline-block p-4 rounded-full bg-[#F43F5E]/10 border border-[#F43F5E]/20 text-[#F43F5E] animate-spin">
                            <RotateCcw className="w-8 h-8" />
                          </div>
                          <p className="text-xs font-mono text-white/40 uppercase tracking-widest animate-pulse">Consulting the Sports Academy trivia logs...</p>
                        </div>
                      )}

                      {!triviaLoading && triviaQuestions.length > 0 && !triviaCompleted && (
                        <div className="space-y-6">
                          
                          {/* Progress bar */}
                          <div className="space-y-2">
                            <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-widest text-[#F43F5E] font-bold">
                              <span>QUESTION {currentTriviaIdx + 1} OF {triviaQuestions.length}</span>
                              <span>SCORE: {triviaScore} pts</span>
                            </div>
                            <div className="w-full bg-[#050505] h-1 rounded-full overflow-hidden">
                              <div 
                                className="bg-[#F43F5E] h-full transition-all duration-300"
                                style={{ width: `${((currentTriviaIdx + 1) / triviaQuestions.length) * 100}%` }}
                              ></div>
                            </div>
                          </div>

                          {/* Trivia Question text */}
                          <h4 className="text-base font-bold text-white leading-relaxed font-sans">
                            {triviaQuestions[currentTriviaIdx].question}
                          </h4>

                          {/* Trivia Multiple Choice list */}
                          <div className="grid grid-cols-1 gap-2.5">
                            {triviaQuestions[currentTriviaIdx].options.map((opt, oIdx) => {
                                const isSelected = selectedOptionIdx === oIdx;
                                const isAnswered = selectedOptionIdx !== null;
                                const isCorrectAnswer = triviaQuestions[currentTriviaIdx].answerIndex === oIdx;

                                let cardStyles = "border border-white/5 text-white/70 bg-[#050505] hover:border-white/20 hover:text-white";
                                if (isAnswered) {
                                  if (isCorrectAnswer) {
                                    cardStyles = "border-emerald-500 text-emerald-400 bg-emerald-500/10 font-bold";
                                  } else if (isSelected) {
                                    cardStyles = "border-[#F43F5E] text-[#F43F5E] bg-[#F43F5E]/10 font-bold";
                                  } else {
                                    cardStyles = "border-white/5 text-white/20 bg-[#050505]/40 opacity-40";
                                  }
                                }

                                return (
                                  <button
                                    key={oIdx}
                                    id={`trivia-opt-${oIdx}`}
                                    onClick={() => {
                                      if (selectedOptionIdx !== null) return;
                                      setSelectedOptionIdx(oIdx);
                                      if (oIdx === triviaQuestions[currentTriviaIdx].answerIndex) {
                                        setTriviaScore(prev => prev + 10);
                                      }
                                    }}
                                    disabled={selectedOptionIdx !== null}
                                    className={`w-full text-left p-4 rounded-xl text-sm transition-all flex items-center justify-between cursor-pointer ${cardStyles}`}
                                  >
                                    <span>{opt}</span>
                                    {isAnswered && isCorrectAnswer && (
                                      <Check className="w-4.5 h-4.5 text-emerald-400 flex-shrink-0" />
                                    )}
                                    {isAnswered && isSelected && !isCorrectAnswer && (
                                      <X className="w-4.5 h-4.5 text-[#F43F5E] flex-shrink-0" />
                                    )}
                                  </button>
                                );
                            })}
                          </div>

                          {/* Explanation summary shown immediately after selecting prompt option */}
                          {selectedOptionIdx !== null && (
                            <motion.div 
                              initial={{ opacity: 0, y: 5 }}
                              animate={{ opacity: 1, y: 0 }}
                              className="p-4 bg-[#050505] border border-white/10 rounded-xl space-y-2.5"
                            >
                              <div className="text-[9px] font-mono font-bold text-[#F43F5E] uppercase tracking-widest">COACH DIALECT</div>
                              <p className="text-xs text-white/70 leading-relaxed">
                                {triviaQuestions[currentTriviaIdx].explanation}
                              </p>
                              
                              <div className="flex justify-end pt-2">
                                <button
                                  onClick={() => {
                                    if (currentTriviaIdx + 1 < triviaQuestions.length) {
                                      setCurrentTriviaIdx(currentTriviaIdx + 1);
                                      setSelectedOptionIdx(null);
                                    } else {
                                      setTriviaCompleted(true);
                                    }
                                  }}
                                  className="bg-[#F43F5E] text-white px-4 py-2 rounded-lg text-[10px] uppercase font-bold tracking-wider hover:scale-105 transition-all flex items-center gap-1.5"
                                >
                                  <span>{currentTriviaIdx + 1 < triviaQuestions.length ? 'Next Question' : 'Finish Trivia'}</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            </motion.div>
                          )}

                        </div>
                      )}

                      {/* Trivia completed, summary statistics displayed */}
                      {!triviaLoading && triviaCompleted && (
                        <div className="text-center py-8 space-y-6">
                          <div className="bg-[#F43F5E]/10 border border-[#F43F5E]/20 text-[#F43F5E] p-5 rounded-full inline-block">
                            <Trophy className="w-12 h-12" />
                          </div>
                          
                          <div className="space-y-2">
                            <h4 className="text-xl font-bold uppercase tracking-wider text-white">Quiz Complete!</h4>
                            <p className="text-xs font-mono uppercase tracking-wider text-white/50">YOUR METRIC: <span className="text-[#F43F5E] font-black text-lg">{triviaScore}</span> POINTS</p>
                            <p className="text-xs text-white/50 max-w-sm mx-auto">
                              Excellent work exploring the core rules! Keep training and learning about our and other 50 sports.
                            </p>
                          </div>

                          <div className="flex items-center justify-center gap-3">
                            <button
                              onClick={generateTriviaForSelectedSport}
                              className="bg-[#F43F5E] text-white px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-widest hover:scale-105 transition-all flex items-center gap-2"
                            >
                              <RotateCcw className="w-4 h-4" />
                              <span>Play Again</span>
                            </button>
                            <button
                              onClick={() => { setDetailTab('about'); }}
                              className="bg-[#050505] border border-white/10 text-white/60 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:border-white/30 transition"
                            >
                              Back to Guide
                            </button>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}

                  {/* SUB-TAB 3: DYNAMIC AI WEEKLY DRILLS WORKOUT GENERATOR */}
                  {detailTab === 'training' && (
                    <motion.div
                      key="training"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 md:p-8 shadow-xl space-y-6"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
                        <div>
                          <h3 className="text-lg font-bold text-white uppercase tracking-wider font-sans">Personalized Drill Roadmap</h3>
                          <p className="text-xs text-white/50">Select standard athletic complexity to generate weekly schedules</p>
                        </div>
                        
                        {/* Selector level */}
                        <div className="flex items-center gap-1 bg-[#050505] p-1 rounded-lg border border-white/10">
                          {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                            <button
                              key={lvl}
                              onClick={() => setTrainingLevel(lvl as any)}
                              className={`px-3 py-1.5 text-[10px] uppercase font-extrabold tracking-wider rounded-md transition-all ${
                                trainingLevel === lvl
                                  ? 'bg-[#F43F5E] text-white font-bold shadow'
                                  : 'text-white/40 hover:text-white'
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Plan request load trigger */}
                      {!trainingLoading && !trainingPlan && (
                        <div className="text-center py-10 space-y-4">
                          <div className="bg-[#050505] p-6 rounded-xl border border-white/5 max-w-sm mx-auto">
                            <Dumbbell className="w-8 h-8 text-[#F43F5E] mx-auto mb-2" />
                            <p className="text-xs text-white/60 leading-relaxed">
                              Ask our AI Sports Coach to construct a standard weekly training roadmap matching your <strong>{trainingLevel}</strong> profile in <strong>{selectedSport.name}</strong>.
                            </p>
                          </div>
                          <button
                            onClick={generateTrainingPlanForSelectedSport}
                            className="bg-[#F43F5E] text-white px-5 py-2.5 rounded-xl text-xs uppercase font-extrabold tracking-widest hover:scale-105 transition-all flex items-center justify-center gap-2 mx-auto cursor-pointer"
                          >
                            <BrainCircuit className="w-4 h-4" />
                            <span>Generate {trainingLevel} Blueprint</span>
                          </button>
                        </div>
                      )}

                      {trainingLoading && (
                        <div className="py-20 text-center space-y-4">
                          <div className="inline-block p-4 rounded-full bg-[#F43F5E]/10 border border-[#F43F5E]/20 text-[#F43F5E] animate-spin">
                            <RotateCcw className="w-8 h-8" />
                          </div>
                          <p className="text-xs font-mono uppercase tracking-wider text-white/45 animate-pulse">Drafting workout schedule metrics...</p>
                        </div>
                      )}

                      {!trainingLoading && trainingPlan && (
                        <div className="space-y-6">
                          
                          {/* Plan overview metrics */}
                          <div className="p-4 rounded-2xl bg-[#050505] border border-white/5 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[9px] font-mono font-bold text-[#F43F5E] uppercase tracking-widest">COACH OVERVIEW</span>
                              <span className="text-[9px] font-mono bg-[#F43F5E]/10 border border-[#F43F5E]/20 px-2.5 py-0.5 rounded text-[#F43F5E] uppercase font-bold tracking-widest">
                                {trainingLevel} level
                              </span>
                            </div>
                            <p className="text-xs text-white/70 leading-relaxed">
                              {trainingPlan.overview}
                            </p>
                          </div>

                          {/* Days drills schedule list */}
                          <div className="space-y-3">
                            {trainingPlan.days.map((day, i) => (
                              <div key={i} className="border border-white/10 bg-[#050505] rounded-2xl p-4 space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <h4 className="text-[10px] font-mono font-bold uppercase text-[#F43F5E] tracking-widest flex items-center gap-1.5">
                                    <Calendar className="w-4 h-4 text-[#F43F5E]" />
                                    <span>{day.dayName}</span>
                                  </h4>
                                  <span className="text-xs italic text-white/50">Focus: {day.focus}</span>
                                </div>
                                <ul className="space-y-1.5 pl-1">
                                  {day.drills.map((drill, dIdx) => (
                                    <li key={dIdx} className="text-xs text-white/80 flex items-start gap-2.5">
                                      <span className="bg-white/5 text-[#F43F5E] font-mono text-[9px] w-4.5 h-4.5 rounded mt-0.5 flex-shrink-0 flex items-center justify-center border border-white/5">
                                        {dIdx + 1}
                                      </span>
                                      <span className="pt-0.5">{drill}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>

                          {/* Protect coach tips list */}
                          <div className="space-y-2">
                            <h4 className="text-[10px] font-mono uppercase tracking-widest text-white/45 font-bold mb-1">Coach Protection Guidelines</h4>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                              {trainingPlan.tips.map((tip, i) => (
                                <div key={i} className="p-3 rounded-xl bg-[#050505] border border-white/5 text-xs text-white/50 leading-relaxed">
                                  {tip}
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Save plan to Arena triggers */}
                          <div className="pt-4 border-t border-white/5 flex flex-col sm:flex-row gap-3 items-center justify-between">
                            <span className="text-xs text-white/45">Save this roadmap to access offline anytime inside 'My Arena'</span>
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                              <button
                                onClick={saveTrainingPlanToArena}
                                className={`w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-widest flex items-center justify-center gap-2 transition-all cursor-pointer ${
                                  savedPlans.some(p => p.sportId === selectedSport.id && p.level === trainingLevel)
                                    ? 'bg-emerald-500/10 border border-emerald-500 text-emerald-400 cursor-default'
                                    : 'bg-[#F43F5E] text-white hover:scale-105'
                                }`}
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>
                                  {savedPlans.some(p => p.sportId === selectedSport.id && p.level === trainingLevel)
                                    ? 'Saved to Arena' : 'Save Roadmap'}
                                </span>
                              </button>
                              <button
                                onClick={generateTrainingPlanForSelectedSport}
                                className="bg-[#050505] border border-white/10 hover:border-white/20 text-white/70 px-4 py-2.5 rounded-xl text-[10px] uppercase font-bold tracking-wider cursor-pointer"
                              >
                                Re-Generate
                              </button>
                            </div>
                          </div>

                        </div>
                      )}

                    </motion.div>
                  )}

                  {/* SUB-TAB 4: COACH DYNAMIC AI CHAT WINDOW */}
                  {detailTab === 'coach' && (
                    <motion.div
                      key="coach"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      className="bg-[#0a0a0a] border border-white/10 rounded-3xl overflow-hidden shadow-xl flex flex-col min-h-[480px]"
                    >
                      {/* Coach chat info header */}
                      <div className="bg-[#050505] p-4 border-b border-white/10 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="bg-[#F43F5E]/10 p-2 rounded-lg text-[#F43F5E]">
                            <MessageSquare className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="text-sm font-bold text-white">{selectedSport.name} Live Coach</h3>
                            <span className="text-[10px] font-mono text-emerald-400 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                              <span>ONLINE / EXPERT ADVISE MODE</span>
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Conversation list window */}
                      <div className="flex-1 p-4 overflow-y-auto space-y-4 max-h-[320px] min-h-[280px]">
                        {chatMessages.map((msg) => {
                          const isAI = msg.sender === 'ai';
                          return (
                            <div key={msg.id} className={`flex ${isAI ? 'justify-start' : 'justify-end'}`}>
                              <div className={`max-w-[85%] p-3.5 rounded-2xl relative ${
                                isAI 
                                  ? 'bg-[#050505] border border-white/10 text-white rounded-tl-none' 
                                  : 'bg-[#F43F5E] text-white font-medium rounded-tr-none'
                              }`}>
                                <div className="text-[10px] font-mono uppercase tracking-wider block opacity-40 mb-1">
                                  {isAI ? 'COACH GUIDE' : 'YOU'}
                                </div>
                                <p className="text-xs leading-relaxed font-sans whitespace-pre-line">
                                  {msg.text}
                                </p>
                              </div>
                            </div>
                          );
                        })}

                        {chatLoading && (
                          <div className="flex justify-start">
                            <div className="bg-[#050505] border border-white/10 p-3.5 rounded-2xl rounded-tl-none">
                              <div className="flex items-center gap-2">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#F43F5E] animate-bounce" style={{ animationDelay: '0ms' }}></span>
                                <span className="w-1.5 h-1.5 rounded-full bg-[#F43F5E] animate-bounce" style={{ animationDelay: '150ms' }}></span>
                                <span className="w-1.5 h-1.5 rounded-full bg-[#F43F5E] animate-bounce" style={{ animationDelay: '300ms' }}></span>
                              </div>
                            </div>
                          </div>
                        )}
                        <div ref={chatBottomRef} />
                      </div>

                      {/* Question submission prompt */}
                      <form onSubmit={handleSendCoachMessage} className="bg-slate-950 p-3 border-t border-slate-850 flex items-center gap-2">
                        <input
                          type="text"
                          value={chatMessageText}
                          onChange={(e) => setChatMessageText(e.target.value)}
                          placeholder={`Ask about gear, safety, techniques, drills, rules for ${selectedSport.name}...`}
                          className="flex-1 bg-[#0a0a0a] border border-white/10 text-xs py-2.5 px-4 rounded-xl text-white focus:outline-none focus:border-[#F43F5E]"
                        />
                        <button
                          type="submit"
                          className="bg-[#F43F5E] text-white p-2.5 rounded-xl hover:scale-105 transition-all text-sm font-bold flex items-center justify-center flex-shrink-0 cursor-pointer"
                          title="Send Message"
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </form>
                    </motion.div>
                  )}

                </AnimatePresence>
              </div>

            </div>
          </motion.div>
        )}

        {/* ======================================= */}
        {/* 3. AI PERSONALIZED SPORT MATCHER QUIZ */}
        {/* ======================================= */}
        {activeTab === 'matcher' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-2xl mx-auto space-y-6"
          >
            {/* Header intro card */}
            <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 md:p-8 space-y-4 shadow-xl">
              <div className="flex items-center gap-3">
                <div className="bg-[#F43F5E]/10 p-3 rounded-xl text-[#F43F5E]">
                  <BrainCircuit className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight font-sans skew-x-[-2deg]">Find Your Perfect Sports Match</h2>
                  <p className="text-xs text-white/50">Let our advanced Google GenAI examine your fitness goals and interest vectors</p>
                </div>
              </div>
            </div>

            {/* Steps interactive rendering */}
            <div className="bg-[#0a0a0a] border border-white/10 rounded-3xl p-6 md:p-8 space-y-6 shadow-xl relative min-h-[360px] flex flex-col justify-between">
              
              {/* STAGES CHIPS PROGRESS */}
              {matcherStep > 0 && matcherStep < 5 && (
                <div className="flex items-center justify-between border-b border-white/5 pb-4">
                  <span className="text-[10px] font-mono font-bold text-white/40 uppercase tracking-widest">STEP {matcherStep} OF 4</span>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4].map((stepNum) => (
                      <div 
                        key={stepNum} 
                        className={`h-1 rounded-full transition-all ${
                          matcherStep === stepNum ? 'w-6 bg-[#F43F5E]' :
                          matcherStep > stepNum ? 'w-2 bg-emerald-500' : 'w-2 bg-white/10'
                        }`}
                      ></div>
                    ))}
                  </div>
                </div>
              )}

              {/* STEP 0: STARTING BANNER */}
              {matcherStep === 0 && (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="space-y-6 py-4 flex-1 flex flex-col justify-center items-center text-center"
                >
                  <div className="bg-[#F43F5E]/10 border border-[#F43F5E]/20 text-[#F43F5E] p-4 rounded-full inline-block animate-pulse">
                    <Sparkles className="w-10 h-10" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-bold text-white uppercase tracking-widest font-sans">AI-Driven Recommendation Engine</h3>
                    <p className="text-xs text-white/60 max-w-sm leading-relaxed">
                      Answer 4 simple profiling questions about your cardiovascular, environment, group size, and adventure tolerances. We will match you against our 50 sports catalog, scoring fits and providing training launch guides!
                    </p>
                  </div>
                  <button
                    onClick={() => setMatcherStep(1)}
                    className="bg-[#F43F5E] text-white px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-105 transition-all flex items-center gap-2 cursor-pointer"
                  >
                    <span>Initiate Sports Diagnostic</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </motion.div>
              )}

              {/* STEP 1: CHOOSE CORE PREFERENCE GOAL */}
              {matcherStep === 1 && (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4 py-2"
                >
                  <h3 className="text-base font-bold text-white uppercase tracking-wider font-sans">1. Select your primary cardiorespiratory or training goal:</h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {[
                      { val: 'Cardiovascular Stamina & Endurance', subtitle: 'Push continuous running, swim bounds, or paddle endurance.' },
                      { val: 'Explosive Power & Muscle Strength', subtitle: 'Gain heavy lifting density, sprinting speed, or combat blocks.' },
                      { val: 'Split-second Reflected Agility & Coordination', subtitle: 'Perfect court rackets, hand-eye spins, and rapid foot lunges.' },
                      { val: 'Recreational Coordination, Mind-Body Focus', subtitle: 'Calm target aiming, posture stability, or buddy snorkeling.' }
                    ].map((g) => (
                      <button
                        key={g.val}
                        onClick={() => {
                          setQuizAnswers(prev => ({ ...prev, fitnessGoal: g.val }));
                          setMatcherStep(2);
                        }}
                        className={`w-full text-left p-4 rounded-2xl border text-sm transition-all flex items-center justify-between cursor-pointer ${
                          quizAnswers.fitnessGoal === g.val
                            ? 'border-[#F43F5E] bg-[#F43F5E]/10 text-white'
                            : 'border-white/5 bg-[#050505] hover:border-white/20 hover:bg-[#050505]/80 text-white/70'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-xs uppercase tracking-wider">{g.val}</div>
                          <div className="text-xs text-white/40 mt-1">{g.subtitle}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/30" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* STEP 2: CHOOSE FAMILY DEEP GROUP PREFERENCE */}
              {matcherStep === 2 && (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4 py-2"
                >
                  <h3 className="text-base font-bold text-white uppercase tracking-wider font-sans">2. What is your preferred social or grouping playstyle?</h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {[
                      { val: 'Large Team', subtitle: 'Coordinate tactics with 5-11 teammates in unified goal-attacks.' },
                      { val: 'Solo Individual Performance', subtitle: 'Work independently against timings, scores, or steep targets.' },
                      { val: 'Duo matches (Flexible Singles/Doubles)', subtitle: 'Symmetrical battles over courts or shared partner buddies.' },
                      { val: 'Any format / Completely Flexible', subtitle: 'I just want to explore matching benefits.' }
                    ].map((s) => (
                      <button
                        key={s.val}
                        onClick={() => {
                          setQuizAnswers(prev => ({ ...prev, groupSize: s.val }));
                          setMatcherStep(3);
                        }}
                        className={`w-full text-left p-4 rounded-2xl border text-sm transition-all flex items-center justify-between cursor-pointer ${
                          quizAnswers.groupSize === s.val
                            ? 'border-[#F43F5E] bg-[#F43F5E]/10 text-white'
                            : 'border-white/5 bg-[#050505] hover:border-white/20 hover:bg-[#050505]/80 text-white/70'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-xs uppercase tracking-wider">{s.val}</div>
                          <div className="text-xs text-white/40 mt-1">{s.subtitle}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/30" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* STEP 3: PICK TARGET ENVIRONMENT */}
              {matcherStep === 3 && (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4 py-2"
                >
                  <h3 className="text-base font-bold text-white uppercase tracking-wider font-sans">3. What natural elements or play environmental zones do you love?</h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {[
                      { val: 'Outdoor Air & Grass/Terrain', subtitle: 'Fresh open air, forests, tracks, dirt, and sunshine.' },
                      { val: 'Indoor Wood & Arenas', subtitle: 'Oiled wooden courts, soft combat mats, or climbing systems.' },
                      { val: 'Ocean, Rivers, Pools (In/On Water)', subtitle: 'Ocean swells, rapid canoe streams, water-polo pools.' },
                      { val: 'Snowy Alpine Paths & Winter Ice', subtitle: 'Piste snowboarding, ice arenas, or speed skating runs.' }
                    ].map((e) => (
                      <button
                        key={e.val}
                        onClick={() => {
                          setQuizAnswers(prev => ({ ...prev, environment: e.val }));
                          setMatcherStep(4);
                        }}
                        className={`w-full text-left p-4 rounded-2xl border text-sm transition-all flex items-center justify-between cursor-pointer ${
                          quizAnswers.environment === e.val
                            ? 'border-[#F43F5E] bg-[#F43F5E]/10 text-white'
                            : 'border-white/5 bg-[#050505] hover:border-white/20 hover:bg-[#050505]/80 text-white/70'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-xs uppercase tracking-wider">{e.val}</div>
                          <div className="text-xs text-white/40 mt-1">{e.subtitle}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/30" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* STEP 4: DEFINE RISKS AND THRILLS */}
              {matcherStep === 4 && (
                <motion.div 
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="space-y-4 py-2"
                >
                  <h3 className="text-base font-bold text-white uppercase tracking-wider font-sans">4. Select your preferred risk or thrill-adrenaline level:</h3>
                  <div className="grid grid-cols-1 gap-2.5">
                    {[
                      { val: 'Standard/Safe & Regulated', subtitle: 'Clean rules, core safety equipment, zero contact risk.' },
                      { val: 'Moderate physical pressure and impacts', subtitle: 'Tactical block spars, dynamic slides, or water polo collisions.' },
                      { val: 'Extreme thrilling adrenaline risks', subtitle: 'Downhill mountain bking, motocross jumps, speed surfing.' }
                    ].map((r) => (
                      <button
                        key={r.val}
                        onClick={() => {
                          const updated = { ...quizAnswers, riskTolerance: r.val };
                          setQuizAnswers(updated);
                          // Submit directly to API
                          setMatcherStep(5);
                          handleSubmitQuiz();
                        }}
                        className={`w-full text-left p-4 rounded-2xl border text-sm transition-all flex items-center justify-between cursor-pointer ${
                          quizAnswers.riskTolerance === r.val
                            ? 'border-[#F43F5E] bg-[#F43F5E]/10 text-white font-semibold'
                            : 'border-white/5 bg-[#050505] hover:border-white/20 hover:bg-[#050505]/80 text-white/70'
                        }`}
                      >
                        <div>
                          <div className="font-bold text-xs uppercase tracking-wider">{r.val}</div>
                          <div className="text-xs text-white/40 mt-1">{r.subtitle}</div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-white/30" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* STEP 5: LOADER / AI RECOMMENDATION PROCESSING RESULTS */}
              {matcherStep === 5 && quizLoading && (
                <div className="py-20 text-center space-y-4 flex flex-col justify-center items-center flex-1">
                  <div className="inline-block p-4 rounded-full bg-[#F43F5E]/10 border border-[#F43F5E]/20 text-[#F43F5E] animate-spin">
                    <RotateCcw className="w-10 h-10" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-mono uppercase tracking-widest text-white/80 animate-pulse">Running advanced sports comparison models...</p>
                    <p className="text-xs text-white/40">Matching your answers dynamically with our 50 sports catalog</p>
                  </div>
                </div>
              )}

              {/* RESULT COMPILATION */}
              {matcherStep === 5 && !quizLoading && matcherResult && (
                <div className="space-y-6 flex-1 py-2">
                  <div className="space-y-1">
                    <h3 className="text-lg font-bold uppercase tracking-wider text-[#F43F5E] font-sans">Your Sports Match Revealed!</h3>
                    <p className="text-xs text-white/50">Our Sports AI has categorized your perfect fit profiles.</p>
                  </div>

                  {/* Recommendation list matches */}
                  <div className="space-y-3.5">
                    {matcherResult.recommendedSports.map((match, idx) => {
                      // Attempt to resolve matches in catalog
                      const matchedSport = SPORTS.find(s => s.id === match.sportId || s.name.toLowerCase() === match.sportName.toLowerCase());
                      
                      return (
                        <div key={idx} className="bg-[#050505] border border-white/10 p-5 rounded-2xl relative overflow-hidden group">
                          
                          {/* Radial badge */}
                          <div className="absolute right-4 top-4 bg-[#F43F5E]/10 border border-[#F43F5E]/20 px-2.5 py-1 rounded text-[10px] text-[#F43F5E] font-mono font-bold tracking-widest">
                            {match.matchScore}% FIT
                          </div>

                          <div className="space-y-2 max-w-[80%]">
                            <span className="text-[9px] uppercase font-mono font-bold text-white/40 tracking-widest block">TOP {idx + 1} MATCH</span>
                            <h4 className="text-base font-bold text-white group-hover:text-[#F43F5E] transition-all uppercase tracking-wide">{match.sportName}</h4>
                            <p className="text-xs text-white/70 italic">"{match.whyForYou}"</p>
                          </div>

                          {matchedSport && (
                            <div className="flex justify-end pt-3 mt-3 border-t border-white/5">
                              <button
                                onClick={() => handleSelectSport(matchedSport)}
                                className="text-[10px] uppercase tracking-wider font-extrabold bg-[#0a0a0a] border border-white/10 hover:border-white/20 text-white hover:text-white px-3.5 py-2 rounded-lg flex items-center gap-1.5 cursor-pointer"
                              >
                                <span>Open Guidebook</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Motivational advice summary */}
                  <div className="p-4 rounded-xl bg-[#050505] border border-white/10 font-sans text-xs text-white/70 leading-relaxed">
                    <span className="font-mono font-bold text-[#F43F5E] uppercase tracking-widest block mb-1">COACH MOTIVATION SUMMARY</span>
                    {matcherResult.adviceSummary}
                  </div>

                  {/* Play Again button */}
                  <div className="flex justify-center pt-2">
                    <button
                      onClick={() => { setMatcherStep(0); }}
                      className="bg-[#F43F5E] text-white px-6 py-3 rounded-2xl text-xs uppercase tracking-widest font-extrabold hover:scale-105 transition-all flex items-center gap-1.5 cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Retake Diagnostic Quiz</span>
                    </button>
                  </div>
                </div>
              )}

              {/* NAVIGATION BUTTONS BACK/NEXT */}
              {matcherStep > 0 && matcherStep < 5 && (
                <div className="flex items-center justify-between pt-4 border-t border-white/5 mt-4">
                  <button
                    onClick={() => setMatcherStep(prev => prev - 1)}
                    className="text-[10px] text-white/50 hover:text-white flex items-center gap-1 font-mono uppercase tracking-widest"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>BACK</span>
                  </button>
                  <span className="text-[9px] font-mono tracking-widest uppercase text-white/30">DIAGNOSTIC VECTORING IN PROCESS</span>
                </div>
              )}

            </div>
          </motion.div>
        )}

        {/* ======================================= */}
        {/* 4. MY ARENA - BOOKMARKS & RECENT PLANS */}
        {/* ======================================= */}
        {activeTab === 'arena' && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-8"
          >
            {/* Quick motiv outline */}
            <div className="relative rounded-3xl bg-[#0a0a0a] border border-white/10 p-6 md:p-8 overflow-hidden shadow-xl">
              <div className="flex items-start gap-4">
                <div className="bg-[#F43F5E]/10 p-3 rounded-2xl text-[#F43F5E]">
                  <Star className="w-6 h-6 stroke-[2]" />
                </div>
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-white uppercase tracking-tight font-sans skew-x-[-2deg]">My Arena Training Grounds</h2>
                  <p className="text-xs text-white/50 animate-pulse">Review bookmarked guides and saved weekly learning roadmaps</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              
              {/* SAVED RECENT WORKOUT PROGRAMS PANEL */}
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <h3 className="text-[10px] font-mono font-bold uppercase text-white/40 tracking-widest">Saved Weekly Workout Roadmaps</h3>
                  <span className="text-xs font-mono text-white/30">{savedPlans.length} plans saved</span>
                </div>

                {savedPlans.length > 0 ? (
                  <div className="space-y-4">
                    {savedPlans.map((spPlan) => (
                      <div key={`${spPlan.sportId}-${spPlan.level}`} className="bg-[#0a0a0a] border border-white/10 rounded-2xl p-4 md:p-6 space-y-4 shadow-md relative">
                        
                        <button
                          onClick={() => removeSavedPlan(spPlan.sportId, spPlan.level)}
                          className="absolute right-4 top-4 hover:bg-white/5 p-1.5 rounded text-white/50 hover:text-[#F43F5E] transition-all border border-transparent hover:border-white/10 cursor-pointer"
                          title="Delete saved plan"
                        >
                          <X className="w-4 h-4" />
                        </button>

                        <div className="space-y-1">
                          <span className="text-[9px] uppercase font-mono px-2 py-0.5 rounded bg-[#F43F5E]/10 text-[#F43F5E] border border-[#F43F5E]/15 font-bold tracking-widest">
                            {spPlan.level} LEVEL
                          </span>
                          <h4 className="text-lg font-bold text-white pt-1 uppercase tracking-wide">{spPlan.sportName} Weekly Plan</h4>
                          <span className="text-[10px] font-mono text-white/40 block">Saved: {spPlan.savedAt}</span>
                        </div>

                        {/* Drills overview snippet */}
                        <div className="p-3.5 rounded-xl bg-[#050505] border border-white/5 text-xs text-white/70 leading-relaxed italic">
                          "{spPlan.plan.overview}"
                        </div>

                        {/* Short drill previews */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          {spPlan.plan.days.map((day, dIdx) => (
                            <div key={dIdx} className="p-3 bg-[#050505] border border-white/5 rounded-xl space-y-1.5">
                              <h5 className="text-[9px] font-mono tracking-widest font-bold uppercase text-[#F43F5E] border-b border-white/5 pb-1">{day.dayName.split(' ')[0]}</h5>
                              <p className="text-[11px] text-white/50 leading-normal line-clamp-2">{day.focus}</p>
                            </div>
                          ))}
                        </div>

                        <div className="flex justify-end pt-2">
                          <button
                            onClick={() => {
                              const resolvedSport = SPORTS.find(s => s.id === spPlan.sportId);
                              if (resolvedSport) {
                                handleSelectSport(resolvedSport);
                                setDetailTab('training');
                                setTrainingPlan(spPlan.plan);
                                setTrainingLevel(spPlan.level as any);
                              }
                            }}
                            className="bg-[#050505] border border-white/10 hover:border-white/20 text-[10px] uppercase tracking-wider font-bold px-3.5 py-2.5 rounded-lg text-white/70 hover:text-white flex items-center gap-1.5 cursor-pointer"
                          >
                            <span>Open In Compendium</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>

                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-[#0a0a0a] p-8 border border-white/10 rounded-2xl text-center space-y-2">
                    <Calendar className="w-8 h-8 text-white/20 mx-auto" />
                    <p className="text-xs text-white/50">You haven't generated or saved any AI Custom Workout Programs yet.</p>
                    <p className="text-[10px] text-white/30">Go to any sport detailed page, open 'AI Training Plans', select level and click Save!</p>
                  </div>
                )}
              </div>

              {/* BOOKMARKED SPORT ROSTERS */}
              <div className="lg:col-span-5 space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <h3 className="text-[10px] font-mono font-bold uppercase text-white/40 tracking-widest">Bookmarked Sports Guides</h3>
                  <span className="text-xs font-mono text-white/30">{bookmarkedIds.length} starred</span>
                </div>

                {bookmarkedIds.length > 0 ? (
                  <div className="grid grid-cols-1 gap-4">
                    {SPORTS.filter(s => bookmarkedIds.includes(s.id)).map((sport) => {
                      const styles = getCategoryStyles(sport.category);
                      return (
                        <div
                          key={sport.id}
                          className="bg-[#0a0a0a] border border-white/10 p-4 rounded-2xl justify-between flex items-center gap-4 hover:border-[#F43F5E]/50 transition-all cursor-pointer"
                          onClick={() => handleSelectSport(sport)}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-lg ${styles.accentBg} ${styles.iconColor}`}>
                              {getSportIcon(sport.icon, "w-5 h-5")}
                            </div>
                            <div>
                              <h4 className="text-sm font-bold text-white uppercase tracking-wide">{sport.name}</h4>
                              <span className="text-[9px] font-mono text-white/40 uppercase tracking-wider">{sport.category.split(' & ')[0]}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              onClick={(e) => toggleBookmark(e, sport.id)}
                              className="p-1.5 rounded bg-[#050505] border border-white/5 text-[#F43F5E] hover:text-white cursor-pointer"
                              title="Un-star sport"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                            <ChevronRight className="w-4 h-4 text-white/30" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-[#0a0a0a] p-8 border border-white/10 rounded-2xl text-center space-y-2">
                    <Star className="w-8 h-8 text-white/20 mx-auto" />
                    <p className="text-xs text-white/50">No starred sports guides saved yet.</p>
                    <p className="text-[10px] text-white/30">Star sports that catch your interest so you can access them quickly.</p>
                  </div>
                )}
              </div>

            </div>
          </motion.div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="mt-20 border-t border-white/5 py-8 text-center text-[10px] text-white/40 font-mono uppercase tracking-widest">
        <p>© 2026 Sportiq Academy & AI Coach. All 50 disciplines mapped. Dynamic diagnostics powered by Google GenAI.</p>
      </footer>
    </div>
  );
}
