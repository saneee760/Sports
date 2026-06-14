import React from 'react';
import { motion } from 'motion/react';
import { Sport } from '../types';
import { 
  Trophy, Dribbble, Award, Shield, Activity, Zap, Waves, Compass, Timer, Flame, Crown, Bike, Target, Star
} from 'lucide-react';

interface SportCardProps {
  key?: React.Key;
  sport: Sport;
  onSelect: (sport: Sport) => void;
  isBookmarked: boolean;
  onToggleBookmark: (e: React.MouseEvent, sportId: string) => void;
}

export function getSportIcon(key: string, className?: string) {
  const cn = className || "w-5 h-5";
  switch (key) {
    case 'Trophy': return <Trophy className={cn} />;
    case 'Dribbble': return <Dribbble className={cn} />;
    case 'Award': return <Award className={cn} />;
    case 'Shield': return <Shield className={cn} />;
    case 'Activity': return <Activity className={cn} />;
    case 'Zap': return <Zap className={cn} />;
    case 'Waves': return <Waves className={cn} />;
    case 'Compass': return <Compass className={cn} />;
    case 'Timer': return <Timer className={cn} />;
    case 'Flame': return <Flame className={cn} />;
    case 'Crown': return <Crown className={cn} />;
    case 'Bike': return <Bike className={cn} />;
    case 'Target': return <Target className={cn} />;
    default: return <Activity className={cn} />;
  }
}

export function getCategoryStyles(category: string) {
  switch (category) {
    case 'Team & Ball Sports':
      return {
        bgGradient: 'from-zinc-950 via-zinc-900/60 to-[#0e0406]',
        borderColor: 'border-white/10 hover:border-[#F43F5E]/60',
        badgeBg: 'bg-[#F43F5E]/10 text-[#F43F5E] border-[#F43F5E]/30',
        iconColor: 'text-[#F43F5E]',
        accentBg: 'bg-[#F43F5E]/10'
      };
    case 'Racket & Court Sports':
      return {
        bgGradient: 'from-zinc-950 via-zinc-900/60 to-[#03140d]/40',
        borderColor: 'border-white/10 hover:border-emerald-500/60',
        badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
        iconColor: 'text-emerald-400',
        accentBg: 'bg-emerald-500/10'
      };
    case 'Athletics & Movement':
      return {
        bgGradient: 'from-zinc-950 via-zinc-900/60 to-[#1c1c04]/30',
        borderColor: 'border-white/10 hover:border-amber-500/60',
        badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
        iconColor: 'text-amber-400',
        accentBg: 'bg-amber-500/10'
      };
    case 'Extreme, Adventure & Wheels':
      return {
        bgGradient: 'from-zinc-950 via-zinc-900/60 to-[#1c0704]/40',
        borderColor: 'border-white/10 hover:border-orange-500/60',
        badgeBg: 'bg-orange-500/10 text-orange-400 border-orange-500/30',
        iconColor: 'text-orange-400',
        accentBg: 'bg-orange-500/10'
      };
    case 'Combat & Target Sports':
      return {
        bgGradient: 'from-zinc-950 via-zinc-900/60 to-[#12041c]/40',
        borderColor: 'border-white/10 hover:border-purple-500/60',
        badgeBg: 'bg-purple-500/10 text-purple-400 border-purple-500/30',
        iconColor: 'text-purple-400',
        accentBg: 'bg-purple-500/10'
      };
    case 'Water & Aquatic Sports':
      return {
        bgGradient: 'from-zinc-950 via-zinc-900/60 to-[#04121c]/40',
        borderColor: 'border-white/10 hover:border-cyan-500/60',
        badgeBg: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30',
        iconColor: 'text-cyan-400',
        accentBg: 'bg-cyan-500/10'
      };
    default:
      return {
        bgGradient: 'from-zinc-950 via-zinc-950/70 to-zinc-900/90',
        borderColor: 'border-white/10 hover:border-white/30',
        badgeBg: 'bg-white/10 text-white border-white/20',
        iconColor: 'text-white',
        accentBg: 'bg-white/5'
      };
  }
}

export function SportCard({ sport, onSelect, isBookmarked, onToggleBookmark }: SportCardProps) {
  const styles = getCategoryStyles(sport.category);

  return (
    <motion.div
      layout
      id={`sport-card-${sport.id}`}
      onClick={() => onSelect(sport)}
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ y: -4, transition: { duration: 0.2 } }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      className={`relative cursor-pointer rounded-2xl border bg-gradient-to-br ${styles.bgGradient} ${styles.borderColor} p-6 shadow-xl transition-all duration-300 backdrop-blur-md overflow-hidden group`}
    >
      {/* Decorative subtle ambient background circle */}
      <div className={`absolute -right-16 -top-16 w-32 h-32 rounded-full filter blur-2xl opacity-5 group-hover:opacity-10 transition-opacity duration-300 ${styles.accentBg}`}></div>

      <div className="flex items-start justify-between mb-4">
        {/* Category Badge & Icon */}
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold tracking-wider ${styles.badgeBg}`}>
          {getSportIcon(sport.icon, "w-4 h-4")}
          <span className="uppercase text-[10px] tracking-widest">{sport.category.split(' & ')[0]}</span>
        </div>

        {/* Bookmark Trigger Button - Rose theme */}
        <button
          id={`bookmark-btn-${sport.id}`}
          onClick={(e) => onToggleBookmark(e, sport.id)}
          className={`p-2 rounded-full border transition-all duration-200 ${
            isBookmarked 
              ? 'bg-[#F43F5E]/20 border-[#F43F5E] text-[#F43F5E] scale-110' 
              : 'border-white/10 text-white/40 hover:text-white hover:border-white/20 bg-white/5'
          }`}
          title={isBookmarked ? "Remove from Arena" : "Add to My Arena"}
        >
          <Star className={`w-4 h-4 ${isBookmarked ? 'fill-current text-[#F43F5E]' : ''}`} />
        </button>
      </div>

      <h3 className="text-xl font-bold tracking-tight text-white group-hover:text-[#F43F5E] transition-colors duration-200 mb-2 font-sans">
        {sport.name}
      </h3>

      <p className="text-sm text-white/60 leading-relaxed line-clamp-2 min-h-[40px] mb-4">
        {sport.tag}
      </p>

      {/* Tech stats row */}
      <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-white/5 font-mono text-xs">
        <span className={`px-2 py-0.5 rounded text-[9px] uppercase font-bold tracking-widest ${
          sport.intensity === 'High' ? 'bg-[#F43F5E]/10 text-[#F43F5E] border border-[#F43F5E]/20' :
          sport.intensity === 'Medium' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
          'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
        }`}>
          {sport.intensity}
        </span>
        <span className="px-2 py-0.5 rounded bg-white/5 border border-white/5 text-white/50 uppercase text-[9px] tracking-wider">
          {sport.environment}
        </span>
        <span className="px-2 py-0.5 rounded bg-black/40 border border-white/5 text-white/40 uppercase text-[9px] tracking-wider ml-auto">
          {sport.playersType}
        </span>
      </div>
    </motion.div>
  );
}
