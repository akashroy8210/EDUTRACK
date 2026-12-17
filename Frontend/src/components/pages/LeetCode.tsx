import { useState, useEffect, useMemo } from 'react';
import {
  AppState,
  UserProfile,
  LeetCodeDailyProblem,
  LeetCodeProfile,
  LeetCodeDailyRecord,
  LeetCodeHistory,
  DsaTopic,
  DsaProblem,
  PracticeLogRecord,
  PrepGuide,
} from '@/data/types';
import { leetcodeApi, profileApi } from '@/api/client';
import { toast } from 'sonner';
import {
  Code,
  ArrowSquareOut,
  Fire,
  Trophy,
  CheckCircle,
  Clock,
  ArrowsClockwise,
  User,
  ListBullets,
  Sparkle,
  CircleNotch,
  Timer,
  WarningCircle,
  CalendarCheck,
  Check,
  MagnifyingGlass,
  GraduationCap,
  Buildings,
  Hash,
  Repeat,
  Stack as StackIcon,
  TreeStructure,
  GitFork,
  ChartBar,
  TrendUp,
  ArrowBendDownLeft,
  ShareNetwork,
  SquaresFour,
  Binary,
  BookOpen,
  X,
  NotePencil,
  SlidersHorizontal,
  ArrowLeft,
  CaretRight,
} from '@phosphor-icons/react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  state: AppState;
  onUpdateUser: (user: UserProfile) => void;
  onNavigateToProfile?: () => void;
}

const DIFFICULTY_COLORS: Record<string, { color: string; bg: string; border: string }> = {
  Easy: {
    color: '#10b981',
    bg: 'rgba(16, 185, 129, 0.12)',
    border: 'rgba(16, 185, 129, 0.3)',
  },
  Medium: {
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.3)',
  },
  Hard: {
    color: '#ef4444',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.3)',
  },
};

const TOPIC_ICONS: Record<string, React.ElementType> = {
  arrays: ListBullets,
  string: Hash,
  hashing: Hash,
  recursion: Repeat,
  stack: StackIcon,
  queue: StackIcon,
  'linked-list': ListBullets,
  'binary-search': MagnifyingGlass,
  trees: TreeStructure,
  bst: GitFork,
  heap: ChartBar,
  greedy: TrendUp,
  backtracking: ArrowBendDownLeft,
  graphs: ShareNetwork,
  dp: SquaresFour,
  trie: TreeStructure,
  'bit-manipulation': Binary,
};

export default function LeetCode({ state, onUpdateUser }: Props) {
  const currentUsername = state.user.leetcodeUsername || '';

  // Main Page View Mode: 'practice' vs 'prep-guide' (Slidable full view)
  const [activeMainView, setActiveMainView] = useState<'practice' | 'prep-guide'>('practice');

  // Daily Challenge & Profile States
  const [daily, setDaily] = useState<LeetCodeDailyProblem | null>(null);
  const [profile, setProfile] = useState<LeetCodeProfile | null>(null);
  const [history, setHistory] = useState<LeetCodeHistory | null>(null);

  const [isLoadingDaily, setIsLoadingDaily] = useState(true);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isUpdatingDailyStatus, setIsUpdatingDailyStatus] = useState(false);

  // Modals
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [connectInput, setConnectInput] = useState('');
  const [isConnecting, setIsConnecting] = useState(false);

  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'solved' | 'attempted' | 'not-started'>('all');

  // SDE & OA Preparation Guide States
  const [prepGuideTab, setPrepGuideTab] = useState<'sheets' | 'oa' | 'interview'>('sheets');
  const [prepGuideData, setPrepGuideData] = useState<PrepGuide | null>(null);
  const [isLoadingPrepGuide, setIsLoadingPrepGuide] = useState(false);

  // Practice & Dynamic Topics States
  const [topics, setTopics] = useState<DsaTopic[]>([]);
  const [selectedTopic, setSelectedTopic] = useState<string>('arrays');
  const [practiceProblems, setPracticeProblems] = useState<DsaProblem[]>([]);
  const [practiceStats, setPracticeStats] = useState<{
    total: number;
    solved: number;
    attempted: number;
    unsolved: number;
    completionRate: number;
  }>({ total: 0, solved: 0, attempted: 0, unsolved: 0, completionRate: 0 });

  const [isLoadingProblems, setIsLoadingProblems] = useState(true);

  // Practice Filters
  const [selectedLevel, setSelectedLevel] = useState<'all' | 'basic' | 'intermediate' | 'advanced'>('all');
  const [selectedDifficulty, setSelectedDifficulty] = useState<'all' | 'Easy' | 'Medium' | 'Hard'>('all');
  const [selectedSheet, setSelectedSheet] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Active View Tab inside Practice: 'unsolved' vs 'log' (Separation of solved vs unsolved)
  const [practiceViewTab, setPracticeViewTab] = useState<'unsolved' | 'log'>('unsolved');

  // Solved Practice Log States
  const [practiceLog, setPracticeLog] = useState<PracticeLogRecord[]>([]);
  const [practiceLogSummary, setPracticeLogSummary] = useState<any>(null);
  const [isLoadingPracticeLog, setIsLoadingPracticeLog] = useState(false);
  const [logSearchQuery, setLogSearchQuery] = useState('');

  // Notes Modal for Practice
  const [activeNoteProblem, setActiveNoteProblem] = useState<DsaProblem | null>(null);
  const [problemNoteText, setProblemNoteText] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  // Profile Syncing
  const [isSyncingProfile, setIsSyncingProfile] = useState(false);

  // Countdown to Next UTC Midnight Daily Problem
  const [countdown, setCountdown] = useState({ hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    function calculateTimeUntilNextDaily() {
      const now = new Date();
      const nextUtc = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1, 0, 0, 0));
      const diffMs = Math.max(0, nextUtc.getTime() - now.getTime());

      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);

      setCountdown({ hours, minutes, seconds });
    }

    calculateTimeUntilNextDaily();
    const interval = setInterval(calculateTimeUntilNextDaily, 1000);
    return () => clearInterval(interval);
  }, []);

  // Fetch Daily Challenge
  const fetchDaily = async () => {
    setIsLoadingDaily(true);
    try {
      const res = await leetcodeApi.getDaily();
      if (res?.daily) {
        setDaily(res.daily);
      }
    } catch (err: any) {
      console.warn('Could not fetch LeetCode daily:', err?.message);
    } finally {
      setIsLoadingDaily(false);
    }
  };

  // Fetch User Profile Stats
  const fetchProfile = async (username: string) => {
    if (!username.trim()) {
      setProfile(null);
      return;
    }
    setIsLoadingProfile(true);
    try {
      const res = await leetcodeApi.getUser(username.trim());
      if (res?.profile) {
        setProfile(res.profile);
      }
    } catch (err: any) {
      console.warn('Could not fetch LeetCode user profile:', err?.message);
    } finally {
      setIsLoadingProfile(false);
    }
  };

  // Fetch Daily History & Streaks
  const fetchHistory = async () => {
    setIsLoadingHistory(true);
    try {
      const res = await leetcodeApi.getHistory();
      if (res) {
        setHistory(res);
      }
    } catch (err: any) {
      console.warn('Could not fetch LeetCode history:', err?.message);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  // Fetch DSA Topics
  const fetchTopics = async () => {
    try {
      const res = await leetcodeApi.getTopics();
      if (res?.topics) {
        setTopics(res.topics);
      }
    } catch (err: any) {
      console.warn('Could not fetch DSA topics:', err?.message);
    }
  };

  // Fetch Practice Problems for selected topic and filters
  const fetchProblems = async () => {
    setIsLoadingProblems(true);
    try {
      const params: Record<string, string> = {
        topic: selectedTopic,
        statusFilter: 'unsolved', // STRICTLY UNSOLVED ONLY FOR PRACTICE QUEUE!
      };
      if (selectedLevel !== 'all') params.level = selectedLevel;
      if (selectedDifficulty !== 'all') params.difficulty = selectedDifficulty;
      if (selectedSheet !== 'all') params.sheet = selectedSheet;
      if (searchQuery.trim()) params.search = searchQuery.trim();

      const res = await leetcodeApi.getProblems(params);
      if (res) {
        setPracticeProblems(res.problems || []);
        if (res.stats) setPracticeStats(res.stats);
      }
    } catch (err: any) {
      console.warn('Could not fetch practice problems:', err?.message);
    } finally {
      setIsLoadingProblems(false);
    }
  };

  // Fetch Solved Practice Log
  const fetchPracticeLog = async () => {
    setIsLoadingPracticeLog(true);
    try {
      const params: Record<string, string> = {};
      if (selectedTopic !== 'all') params.topic = selectedTopic;
      if (logSearchQuery.trim()) params.search = logSearchQuery.trim();

      const res = await leetcodeApi.getPracticeLog(params);
      if (res) {
        setPracticeLog(res.records || []);
        setPracticeLogSummary(res.summary || null);
      }
    } catch (err: any) {
      console.warn('Could not fetch practice log:', err?.message);
    } finally {
      setIsLoadingPracticeLog(false);
    }
  };

  // Fetch SDE & OA Prep Guide
  const fetchPrepGuide = async () => {
    if (prepGuideData) return;
    setIsLoadingPrepGuide(true);
    try {
      const res = await leetcodeApi.getPrepGuide();
      if (res?.guide) {
        setPrepGuideData(res.guide);
      }
    } catch (err: any) {
      console.warn('Could not fetch prep guide:', err?.message);
    } finally {
      setIsLoadingPrepGuide(false);
    }
  };

  // Initial Load
  useEffect(() => {
    fetchDaily();
    fetchHistory();
    fetchTopics();
    if (currentUsername) {
      fetchProfile(currentUsername);
    }
  }, [currentUsername]);

  // Load problems whenever topic or filters change
  useEffect(() => {
    fetchProblems();
  }, [selectedTopic, selectedLevel, selectedDifficulty, selectedSheet, searchQuery]);

  // Load solved log whenever switching to log tab or topic changes
  useEffect(() => {
    if (practiceViewTab === 'log') {
      fetchPracticeLog();
    }
  }, [practiceViewTab, selectedTopic, logSearchQuery]);

  // Auto-sync Today's Daily Problem if solved on LeetCode
  useEffect(() => {
    if (!profile || !daily) return;
    const solvedSlugs = new Set(profile.recentSolvedSlugs || []);
    if (daily.status !== 'solved' && solvedSlugs.has(daily.titleSlug)) {
      setDaily(prev => (prev ? { ...prev, status: 'solved' } : null));
      leetcodeApi.updateDailyStatus({
        date: daily.date,
        problemNumber: daily.problemNumber,
        title: daily.title,
        titleSlug: daily.titleSlug,
        difficulty: daily.difficulty,
        status: 'solved',
      }).then(() => fetchHistory()).catch(() => {});
      toast.success(`Automatically marked Today's Daily Problem as Solved from LeetCode! 🔥`);
    }
  }, [profile, daily?.titleSlug, daily?.date]);

  // Handle Connecting LeetCode Username
  const handleConnect = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const username = connectInput.trim();
    if (!username) return;

    setIsConnecting(true);
    try {
      const res = await leetcodeApi.connect(username);
      const cleanUsername = res.profile?.username || username;
      const updatedUser: UserProfile = {
        ...state.user,
        leetcodeUsername: cleanUsername,
      };

      await profileApi.update({
        leetcodeUsername: cleanUsername,
      });

      onUpdateUser(updatedUser);
      setProfile(res.profile);
      toast.success(`Saved and connected LeetCode profile: @${cleanUsername}!`);
      setShowConnectModal(false);
      setConnectInput('');

      // Auto-sync problem log
      triggerProfileSync();
    } catch (err: any) {
      toast.error(err?.message || `Could not find LeetCode account "${username}".`);
    } finally {
      setIsConnecting(false);
    }
  };

  // Update Daily Challenge Status
  const handleDailyStatusChange = async (newStatus: 'not-started' | 'attempted' | 'solved') => {
    if (!daily || isUpdatingDailyStatus) return;
    setIsUpdatingDailyStatus(true);

    try {
      await leetcodeApi.updateDailyStatus({
        date: daily.date,
        problemNumber: daily.problemNumber,
        title: daily.title,
        titleSlug: daily.titleSlug,
        difficulty: daily.difficulty,
        status: newStatus,
      });

      setDaily(prev => (prev ? { ...prev, status: newStatus } : null));
      await fetchHistory();

      if (newStatus === 'solved') {
        toast.success(`Solved Today's Daily Problem: "${daily.title}"! 🔥`);
      } else if (newStatus === 'attempted') {
        toast.info(`Marked "${daily.title}" as Attempted.`);
      } else {
        toast.info(`Status reset to Not Started.`);
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update daily problem status.');
    } finally {
      setIsUpdatingDailyStatus(false);
    }
  };

  // Mark Practice Problem as Solved / Attempted
  const handlePracticeStatusUpdate = async (problem: DsaProblem, newStatus: 'todo' | 'attempted' | 'solved') => {
    try {
      await leetcodeApi.updatePracticeStatus({
        problemId: problem.problemId,
        title: problem.title,
        titleSlug: problem.titleSlug,
        difficulty: problem.difficulty,
        topic: problem.topic,
        level: problem.level,
        status: newStatus,
        notes: problem.notes || '',
        sheets: problem.sheets || [],
        companies: problem.companies || [],
      });

      if (newStatus === 'solved') {
        toast.success(`Marked "${problem.title}" as Solved! Moved to Solved Log.`);
        // Remove immediately from unsolved queue to keep view clean!
        setPracticeProblems(prev => prev.filter(p => p.titleSlug !== problem.titleSlug));
        setPracticeStats(prev => ({
          ...prev,
          solved: prev.solved + 1,
          unsolved: Math.max(0, prev.unsolved - 1),
          completionRate: prev.total ? Math.round(((prev.solved + 1) / prev.total) * 100) : 0,
        }));
      } else {
        setPracticeProblems(prev =>
          prev.map(p => (p.titleSlug === problem.titleSlug ? { ...p, status: newStatus } : p))
        );
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to update status.');
    }
  };

  // Trigger Live LeetCode Sync for Profile
  const triggerProfileSync = async () => {
    if (!currentUsername) {
      setShowConnectModal(true);
      return;
    }

    setIsSyncingProfile(true);
    toast.info(`Syncing accepted LeetCode submissions for @${currentUsername}...`);
    try {
      await fetchProfile(currentUsername);
      const res = await leetcodeApi.syncPractice();
      if (res?.syncedCount > 0) {
        toast.success(`Successfully synced ${res.syncedCount} solved problems from LeetCode!`);
      } else {
        toast.success('Your practice list is already up to date with LeetCode!');
      }
      await fetchProblems();
      if (practiceViewTab === 'log') {
        await fetchPracticeLog();
      }
    } catch (err: any) {
      toast.error(err?.message || 'Failed to sync with LeetCode profile.');
    } finally {
      setIsSyncingProfile(false);
    }
  };

  // Save Notes for a problem
  const handleSaveNotes = async () => {
    if (!activeNoteProblem) return;
    setIsSavingNote(true);
    try {
      await leetcodeApi.updatePracticeStatus({
        problemId: activeNoteProblem.problemId,
        title: activeNoteProblem.title,
        titleSlug: activeNoteProblem.titleSlug,
        difficulty: activeNoteProblem.difficulty,
        topic: activeNoteProblem.topic,
        level: activeNoteProblem.level,
        status: activeNoteProblem.status,
        notes: problemNoteText,
        sheets: activeNoteProblem.sheets || [],
        companies: activeNoteProblem.companies || [],
      });

      toast.success('Approach notes saved successfully!');
      setPracticeProblems(prev =>
        prev.map(p => (p.titleSlug === activeNoteProblem.titleSlug ? { ...p, notes: problemNoteText } : p))
      );
      if (practiceViewTab === 'log') {
        fetchPracticeLog();
      }
      setActiveNoteProblem(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save notes.');
    } finally {
      setIsSavingNote(false);
    }
  };

  // Switch to Practice with a specific sheet filter applied
  const handlePracticeSheet = (sheetFilter: string, sheetName: string) => {
    setSelectedSheet(sheetFilter);
    setActiveMainView('practice');
    toast.success(`Viewing ${sheetName} problems in Practice Queue!`);
  };

  const diffMeta = daily ? (DIFFICULTY_COLORS[daily.difficulty] || DIFFICULTY_COLORS.Medium) : DIFFICULTY_COLORS.Medium;

  // Filtered Daily History
  const filteredHistory = useMemo(() => {
    if (!history?.records) return [];
    if (historyFilter === 'all') return history.records;
    return history.records.filter(r => r.status === historyFilter);
  }, [history?.records, historyFilter]);

  // Overall Solved Percentages
  const easyRatio = profile?.totalSolved ? Math.round((profile.easySolved / profile.totalSolved) * 100) : 0;
  const mediumRatio = profile?.totalSolved ? Math.round((profile.mediumSolved / profile.totalSolved) * 100) : 0;
  const hardRatio = profile?.totalSolved ? Math.round((profile.hardSolved / profile.totalSolved) * 100) : 0;

  return (
    <div className="space-y-6 pb-24 md:pb-16 select-none">
      {/* ========================================================
          TOP HEADER & VIEW SWITCHER (PRACTICE VS SDE PREP HUB)
          ======================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-amber-500/15 border border-amber-500/30 text-amber-400 shadow-[0_0_15px_rgba(245,158,11,0.2)]">
              <Code size={22} weight="bold" />
            </div>
            <div>
              <h1 className="text-2xl font-bold flex items-center gap-2" style={{ color: '#e2e8f0' }}>
                <span>LeetCode & FAANG DSA Prep</span>
              </h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Topic-by-topic mastery from Basic to Advanced, official daily challenges, and SDE interview roadmap
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls: View Switcher, Connect, Sync */}
        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          {/* Top-Level Mode Switcher Pills: Practice vs Prep Hub */}
          <div className="flex items-center gap-1 p-1 bg-[#161b22] border border-[#2d3748] rounded-xl shadow-xs">
            <button
              onClick={() => setActiveMainView('practice')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeMainView === 'practice'
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Code size={14} weight="bold" />
              <span>DSA Practice</span>
            </button>

            <button
              onClick={() => {
                fetchPrepGuide();
                setActiveMainView('prep-guide');
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                activeMainView === 'prep-guide'
                  ? 'bg-indigo-600 text-white font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GraduationCap size={15} weight="bold" />
              <span>SDE & OA Prep Hub</span>
            </button>
          </div>

          {/* Profile Connection Badge / Button */}
          {currentUsername ? (
            <div className="flex items-center gap-2 bg-[#161b22] border border-[#2d3748] px-3 py-1.5 rounded-xl shadow-xs">
              <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
              <div className="text-xs">
                <span className="text-slate-400">Handle: </span>
                <span className="font-semibold text-slate-200 font-mono">@{currentUsername}</span>
              </div>
            </div>
          ) : (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                setConnectInput('');
                setShowConnectModal(true);
              }}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-amber-500/15 border border-amber-500/30 text-amber-300 hover:bg-amber-500/25 transition-all flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <User size={15} weight="bold" />
              <span>Connect LeetCode</span>
            </motion.button>
          )}

          {/* Sync from LeetCode Button */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            disabled={isSyncingProfile}
            onClick={triggerProfileSync}
            className="p-2 rounded-xl text-slate-400 hover:text-emerald-300 bg-[#161b22] border border-[#2d3748] hover:border-emerald-500/40 transition-all cursor-pointer"
            title="Auto-sync Solved Questions from your connected LeetCode profile"
          >
            <ArrowsClockwise size={16} className={isSyncingProfile ? 'animate-spin text-emerald-400' : ''} />
          </motion.button>
        </div>
      </div>

      {/* ========================================================
          ANIMATED SLIDABLE VIEWS:
          VIEW 1: DSA Practice & Daily Tracker
          VIEW 2: SDE & Online Assessment (OA) Placement Hub
          ======================================================== */}
      <AnimatePresence mode="wait">
        {activeMainView === 'practice' ? (
          /* ========================================================
             VIEW 1: DSA PRACTICE & DAILY TRACKER
             ======================================================== */
          <motion.div
            key="practice-view"
            initial={{ opacity: 0, x: -30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="space-y-6"
          >
            {/* MAIN TOP GRID: DAILY PROBLEM (LEFT) & PROFILE METRICS (RIGHT) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left Column: Today's Daily Problem Card */}
              <div className="lg:col-span-7 space-y-4">
                <div
                  className="rounded-2xl p-5 md:p-6 transition-all shadow-md relative overflow-hidden"
                  style={{
                    background: 'linear-gradient(135deg, #161b22 0%, #1a2230 100%)',
                    border: '1px solid #2d3748',
                  }}
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-amber-500 via-emerald-500 to-indigo-500" />

                  {/* Header / Countdown */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#2d3748]/70">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-400 border border-amber-500/25 font-mono">
                        Today's Daily Challenge
                      </span>
                      <span className="text-xs text-slate-400 font-mono">{daily?.date}</span>
                    </div>

                    {/* Countdown Ticker */}
                    <div className="flex items-center gap-1.5 text-xs text-slate-300 bg-[#0d1117] px-3 py-1.5 rounded-lg border border-[#2d3748] font-mono">
                      <Timer size={14} className="text-amber-400" />
                      <span className="text-slate-400">Next challenge in:</span>
                      <span className="font-bold text-amber-400">
                        {String(countdown.hours).padStart(2, '0')}:
                        {String(countdown.minutes).padStart(2, '0')}:
                        {String(countdown.seconds).padStart(2, '0')}
                      </span>
                    </div>
                  </div>

                  {/* Problem Details */}
                  {isLoadingDaily ? (
                    <div className="py-12 flex flex-col items-center justify-center gap-3">
                      <CircleNotch size={28} className="animate-spin text-amber-400" />
                      <span className="text-xs text-slate-400 font-mono">Loading today's challenge...</span>
                    </div>
                  ) : daily ? (
                    <div className="pt-4 space-y-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className="text-xs font-mono font-bold text-slate-400 bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700">
                              #{daily.problemNumber || '---'}
                            </span>
                            <span
                              className="text-xs font-semibold px-2.5 py-0.5 rounded-md"
                              style={{ background: diffMeta.bg, color: diffMeta.color, border: `1px solid ${diffMeta.border}` }}
                            >
                              {daily.difficulty}
                            </span>
                          </div>

                          <h2 className="text-lg md:text-xl font-bold text-slate-100 hover:text-amber-400 transition-colors">
                            <a href={daily.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 group">
                              <span>{daily.title}</span>
                              <ArrowSquareOut size={16} className="text-slate-500 group-hover:text-amber-400 transition-colors" />
                            </a>
                          </h2>
                        </div>

                        {/* Solve Button */}
                        <a
                          href={daily.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            if (daily.status === 'not-started') {
                              handleDailyStatusChange('attempted');
                            }
                          }}
                          className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono flex items-center gap-1.5 transition-all shadow-[0_0_15px_rgba(245,158,11,0.3)] self-start cursor-pointer font-bold"
                        >
                          <span>Solve on LeetCode</span>
                          <ArrowSquareOut size={14} weight="bold" />
                        </a>
                      </div>

                      {/* Topic Tags */}
                      {daily.topicTags && daily.topicTags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {daily.topicTags.map((tag: string) => (
                            <span
                              key={tag}
                              className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#1c2230] text-slate-300 border border-[#2d3748]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Problem Status Selector */}
                      <div className="pt-2 border-t border-[#2d3748]/60">
                        <div className="text-xs text-slate-400 mb-2 font-medium">Your Challenge Status for Today:</div>
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'not-started', label: 'Not Started', color: '#94a3b8' },
                            { id: 'attempted', label: 'Attempted', color: '#f59e0b' },
                            { id: 'solved', label: 'Solved', color: '#10b981' },
                          ].map(st => {
                            const isActive = daily.status === st.id;
                            return (
                              <button
                                key={st.id}
                                disabled={isUpdatingDailyStatus}
                                onClick={() => handleDailyStatusChange(st.id as any)}
                                className="py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer text-center"
                                style={{
                                  background: isActive ? `${st.color}22` : '#0d1117',
                                  color: isActive ? st.color : '#94a3b8',
                                  border: `1px solid ${isActive ? st.color : '#2d3748'}`,
                                }}
                              >
                                {isActive && <Check size={13} weight="bold" />}
                                <span>{st.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Could not load today's daily question.
                    </div>
                  )}
                </div>

                {/* Streaks Banner */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl p-4 bg-[#161b22] border border-[#2d3748] flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-500/15 border border-orange-500/30 text-orange-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_12px_rgba(249,115,22,0.2)]">
                      <Fire size={22} weight="fill" />
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Current Streak</div>
                      <div className="text-xl font-bold font-mono text-orange-400">
                        {history?.currentStreak || profile?.currentStreak || 0} <span className="text-xs text-slate-500">days</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl p-4 bg-[#161b22] border border-[#2d3748] flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_12px_rgba(245,158,11,0.2)]">
                      <Trophy size={22} weight="fill" />
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Longest Streak</div>
                      <div className="text-xl font-bold font-mono text-amber-400">
                        {history?.longestStreak || 0} <span className="text-xs text-slate-500">days</span>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl p-4 bg-[#161b22] border border-[#2d3748] flex items-center gap-3 col-span-2 sm:col-span-1">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center flex-shrink-0 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
                      <CheckCircle size={22} weight="fill" />
                    </div>
                    <div>
                      <div className="text-xs text-slate-400">Daily Solved</div>
                      <div className="text-xl font-bold font-mono text-emerald-400">
                        {history?.solvedCount || 0} <span className="text-xs text-slate-500">problems</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Profile Solved Stats & Breakdown */}
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl p-5 md:p-6 bg-[#161b22] border border-[#2d3748] space-y-5 shadow-sm">
                  <div className="flex items-center justify-between pb-3 border-b border-[#2d3748]">
                    <div className="flex items-center gap-2">
                      <Sparkle size={18} weight="fill" className="text-amber-400" />
                      <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wide font-mono">
                        LeetCode Profile Stats
                      </h3>
                    </div>
                    {profile?.ranking ? (
                      <span className="text-xs text-slate-400 font-mono">
                        Rank #{profile.ranking.toLocaleString()}
                      </span>
                    ) : null}
                  </div>

                  {isLoadingProfile ? (
                    <div className="py-8 flex flex-col items-center justify-center gap-2">
                      <CircleNotch size={22} className="animate-spin text-amber-400" />
                      <span className="text-xs text-slate-500 font-mono">Fetching profile stats...</span>
                    </div>
                  ) : profile ? (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-[#0d1117] border border-[#2d3748] flex items-center justify-between">
                        <div>
                          <div className="text-xs text-slate-400">Total Solved</div>
                          <div className="text-2xl font-bold font-mono text-slate-100 mt-0.5">
                            {profile.totalSolved}
                          </div>
                        </div>
                        {profile.avatar && (
                          <img
                            src={profile.avatar}
                            alt={profile.username}
                            className="w-12 h-12 rounded-xl object-cover border border-[#2d3748]"
                          />
                        )}
                      </div>

                      {/* Easy, Medium, Hard Breakdown */}
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-emerald-400">Easy</span>
                            <span className="font-mono text-slate-300">
                              {profile.easySolved} <span className="text-slate-500">({easyRatio}%)</span>
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                              style={{ width: `${easyRatio}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-amber-400">Medium</span>
                            <span className="font-mono text-slate-300">
                              {profile.mediumSolved} <span className="text-slate-500">({mediumRatio}%)</span>
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-amber-500 transition-all duration-500"
                              style={{ width: `${mediumRatio}%` }}
                            />
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-rose-400">Hard</span>
                            <span className="font-mono text-slate-300">
                              {profile.hardSolved} <span className="text-slate-500">({hardRatio}%)</span>
                            </span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-rose-500 transition-all duration-500"
                              style={{ width: `${hardRatio}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="py-8 text-center space-y-3">
                      <WarningCircle size={28} className="mx-auto text-amber-400" />
                      <p className="text-xs text-slate-400 max-w-xs mx-auto">
                        Connect your LeetCode username to automatically sync your solved submissions and rank.
                      </p>
                      <button
                        onClick={() => setShowConnectModal(true)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30 transition-all cursor-pointer"
                      >
                        Link Account
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* TOPIC-BY-TOPIC DSA PRACTICE SECTION (BASIC TO ADVANCED) */}
            <div
              className="rounded-2xl p-5 md:p-6 border space-y-6 shadow-sm"
              style={{
                background: 'linear-gradient(135deg, #161b22 0%, #111827 100%)',
                borderColor: '#2d3748',
              }}
            >
              {/* Section Header & View Tabs (Unsolved Queue vs Solved Log) */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#2d3748]">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center flex-shrink-0">
                      <SquaresFour size={20} weight="bold" />
                    </div>
                    <h2 className="text-lg font-bold text-slate-100">
                      Topic-Wise DSA Curriculum
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-mono">
                      Basic to Advanced & FAANG
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    Select a DSA topic to practice. Questions are fetched dynamically and categorized by difficulty and company tags.
                  </p>
                </div>

                {/* VIEW TABS: Unsolved Queue vs Solved Log */}
                <div className="flex items-center gap-2 bg-[#0d1117] p-1 rounded-xl border border-[#2d3748] self-start lg:self-auto">
                  <button
                    onClick={() => setPracticeViewTab('unsolved')}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      practiceViewTab === 'unsolved'
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <ListBullets size={14} weight="bold" />
                    <span>Unsolved Queue</span>
                    {practiceStats.unsolved > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-900/60 font-mono text-indigo-200">
                        {practiceStats.unsolved}
                      </span>
                    )}
                  </button>

                  <button
                    onClick={() => setPracticeViewTab('log')}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      practiceViewTab === 'log'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <CheckCircle size={14} weight="fill" />
                    <span>Solved Log</span>
                    {practiceStats.solved > 0 && (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-900/60 font-mono text-emerald-200">
                        {practiceStats.solved}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Quick C++ Prerequisite Link Banner for Beginners */}
              <div className="p-3 rounded-xl bg-[#0d1117] border border-[#2d3748] flex items-center justify-between gap-3 text-xs flex-wrap">
                <div className="flex items-center gap-2 text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse flex-shrink-0" />
                  <span>
                    New to DSA or need to learn C++ / STL first? Start with the official structured guide:
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href="https://takeuforward.org/c-plus-plus/cpp-for-beginners/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 font-semibold font-mono text-[11px] transition-all cursor-pointer shadow-xs"
                  >
                    <span>Take U Forward C++ for Beginners</span>
                    <ArrowSquareOut size={12} weight="bold" />
                  </a>
                  <a
                    href="https://takeuforward.org/c/c-plus-plus-stl-complete-guide/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 font-mono text-[11px] transition-all cursor-pointer"
                  >
                    <span>C++ STL Guide</span>
                    <ArrowSquareOut size={12} />
                  </a>
                </div>
              </div>

              {/* TOPIC SELECTOR PILLS */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span className="font-semibold text-slate-300">Choose DSA Topic:</span>
                  <span className="text-[11px] font-mono text-slate-500">
                    {topics.length} Topics Available
                  </span>
                </div>

                <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-slate-700">
                  {topics.map(t => {
                    const isSelected = selectedTopic === t.id;
                    const IconComp = TOPIC_ICONS[t.id] || ListBullets;

                    return (
                      <button
                        key={t.id}
                        onClick={() => setSelectedTopic(t.id)}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all cursor-pointer border ${
                          isSelected
                            ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200 shadow-[0_0_12px_rgba(99,102,241,0.25)]'
                            : 'bg-[#161b22] border-[#2d3748] text-slate-400 hover:text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <IconComp size={15} weight={isSelected ? 'bold' : 'regular'} />
                        <span>{t.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* TAB 1: UNSOLVED PRACTICE QUEUE (Solved questions hidden) */}
              {practiceViewTab === 'unsolved' ? (
                <div className="space-y-4">
                  {/* Filter Toolbar: Level, Difficulty, Sheets, Search */}
                  <div className="p-4 rounded-xl bg-[#0d1117] border border-[#2d3748] space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                        <SlidersHorizontal size={15} className="text-indigo-400" />
                        <span>Filter Practice Problems:</span>
                      </div>

                      {/* Topic Progress Bar */}
                      <div className="flex items-center gap-2 text-xs font-mono text-slate-400">
                        <span>Topic Mastery:</span>
                        <div className="w-28 h-2 rounded-full bg-slate-800 overflow-hidden border border-slate-700">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
                            style={{ width: `${practiceStats.completionRate}%` }}
                          />
                        </div>
                        <span className="text-emerald-400 font-bold">{practiceStats.completionRate}%</span>
                        <span className="text-slate-500">({practiceStats.solved}/{practiceStats.total})</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                      {/* Mastery Level */}
                      <div>
                        <label className="block text-[11px] font-medium text-slate-400 mb-1">
                          Mastery Level:
                        </label>
                        <select
                          value={selectedLevel}
                          onChange={e => setSelectedLevel(e.target.value as any)}
                          className="w-full bg-[#161b22] border border-[#2d3748] rounded-xl px-3 py-1.5 text-xs text-slate-200 font-medium focus:outline-none focus:border-indigo-500 cursor-pointer"
                        >
                          <option value="all">All Levels</option>
                          <option value="basic">🟢 Basic (Foundation)</option>
                          <option value="intermediate">🟡 Intermediate (Core FAANG)</option>
                          <option value="advanced">🔴 Advanced (Bar-Raiser)</option>
                        </select>
                      </div>

                      {/* Difficulty */}
                      <div>
                        <label className="block text-[11px] font-medium text-slate-400 mb-1">
                          Difficulty:
                        </label>
                        <select
                          value={selectedDifficulty}
                          onChange={e => setSelectedDifficulty(e.target.value as any)}
                          className="w-full bg-[#161b22] border border-[#2d3748] rounded-xl px-3 py-1.5 text-xs text-slate-200 font-medium focus:outline-none focus:border-indigo-500 cursor-pointer"
                        >
                          <option value="all">All Difficulties</option>
                          <option value="Easy">Easy</option>
                          <option value="Medium">Medium</option>
                          <option value="Hard">Hard</option>
                        </select>
                      </div>

                      {/* Curated Sheet Tag */}
                      <div>
                        <label className="block text-[11px] font-medium text-slate-400 mb-1">
                          Curated Sheet:
                        </label>
                        <select
                          value={selectedSheet}
                          onChange={e => setSelectedSheet(e.target.value)}
                          className="w-full bg-[#161b22] border border-[#2d3748] rounded-xl px-3 py-1.5 text-xs text-slate-200 font-medium focus:outline-none focus:border-indigo-500 cursor-pointer"
                        >
                          <option value="all">All Curated Sheets</option>
                          <option value="Striver SDE">Striver's SDE Sheet</option>
                          <option value="NeetCode 150">NeetCode 150</option>
                          <option value="Blind 75">Blind 75</option>
                          <option value="Love Babbar 450">Love Babbar 450</option>
                        </select>
                      </div>

                      {/* Search */}
                      <div>
                        <label className="block text-[11px] font-medium text-slate-400 mb-1">
                          Search Question:
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={e => setSearchQuery(e.target.value)}
                            placeholder="e.g. Two Sum, 53, subarray..."
                            className="w-full bg-[#161b22] border border-[#2d3748] rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
                          />
                          <MagnifyingGlass size={14} className="absolute left-2.5 top-2.5 text-slate-500" />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Notice about solved problems being cleanly separated */}
                  <div className="flex items-center justify-between text-[11px] text-slate-400 px-1">
                    <span className="flex items-center gap-1.5">
                      <CheckCircle size={14} className="text-emerald-400" />
                      <span>Solved questions are automatically moved to your <strong>Solved Log</strong> to keep your queue focused.</span>
                    </span>
                    <button
                      onClick={() => setPracticeViewTab('log')}
                      className="text-indigo-400 hover:text-indigo-300 font-medium underline cursor-pointer"
                    >
                      View Solved Log ({practiceStats.solved}) →
                    </button>
                  </div>

                  {/* Questions List */}
                  {isLoadingProblems ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-3">
                      <CircleNotch size={28} className="animate-spin text-indigo-400" />
                      <span className="text-xs text-slate-400 font-mono">Fetching questions from LeetCode...</span>
                    </div>
                  ) : practiceProblems.length > 0 ? (
                    <div className="space-y-3">
                      {practiceProblems.map((p, idx) => {
                        const dColor = DIFFICULTY_COLORS[p.difficulty] || DIFFICULTY_COLORS.Medium;
                        const isAttempted = p.status === 'attempted';

                        return (
                          <div
                            key={p.titleSlug}
                            className="rounded-xl p-4 border transition-all hover:border-slate-600 bg-[#0d1117] flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                            style={{ borderColor: isAttempted ? 'rgba(245, 158, 11, 0.4)' : '#2d3748' }}
                          >
                            <div className="space-y-2 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="w-6 h-6 rounded-md bg-slate-800 text-[11px] font-mono font-bold text-slate-400 flex items-center justify-center border border-slate-700/60">
                                  {p.problemId ? `#${p.problemId}` : idx + 1}
                                </span>

                                <h3 className="text-sm font-bold text-slate-100 hover:text-indigo-300 transition-colors">
                                  <a href={p.link} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5">
                                    <span>{p.title}</span>
                                    <ArrowSquareOut size={13} className="text-slate-500" />
                                  </a>
                                </h3>

                                <span
                                  className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider font-mono"
                                  style={{ color: dColor.color, background: dColor.bg, border: `1px solid ${dColor.border}` }}
                                >
                                  {p.difficulty}
                                </span>

                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700 capitalize font-mono">
                                  {p.level === 'basic' ? '🟢 Basic' : p.level === 'intermediate' ? '🟡 Core FAANG' : '🔴 Bar-Raiser'}
                                </span>

                                {p.acceptance && (
                                  <span className="text-[10px] text-slate-500 font-mono">
                                    Acc: {p.acceptance}
                                  </span>
                                )}
                              </div>

                              {p.summary && (
                                <p className="text-xs text-slate-400 leading-relaxed max-w-3xl">
                                  {p.summary}
                                </p>
                              )}

                              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                                {p.sheets?.map(sheet => (
                                  <span
                                    key={sheet}
                                    className="px-2 py-0.5 rounded text-[10px] font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/25 flex items-center gap-1"
                                  >
                                    <BookOpen size={10} />
                                    <span>{sheet}</span>
                                  </span>
                                ))}

                                {p.companies?.map(comp => (
                                  <span
                                    key={comp}
                                    className="px-2 py-0.5 rounded text-[10px] font-medium bg-slate-800/80 text-slate-300 border border-slate-700/60 flex items-center gap-1"
                                  >
                                    <Buildings size={10} className="text-amber-400" />
                                    <span>{comp}</span>
                                  </span>
                                ))}
                              </div>
                            </div>

                            <div className="flex items-center gap-2 self-start lg:self-auto flex-wrap justify-end">
                              <button
                                onClick={() => {
                                  setActiveNoteProblem(p);
                                  setProblemNoteText(p.notes || '');
                                }}
                                className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 bg-slate-800/50 hover:bg-slate-800 border border-slate-700 transition-all cursor-pointer flex items-center gap-1"
                                title="Write down your time/space complexity approach notes"
                              >
                                <NotePencil size={14} />
                                <span>{p.notes ? 'Notes' : 'Add Note'}</span>
                              </button>

                              {isAttempted ? (
                                <span className="px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono">
                                  Attempted
                                </span>
                              ) : (
                                <button
                                  onClick={() => handlePracticeStatusUpdate(p, 'attempted')}
                                  className="px-2.5 py-1.5 rounded-xl text-xs font-medium text-slate-400 hover:text-amber-300 bg-slate-800/40 hover:bg-amber-500/10 border border-slate-700 hover:border-amber-500/30 transition-all cursor-pointer"
                                >
                                  Mark Attempted
                                </button>
                              )}

                              <button
                                onClick={() => handlePracticeStatusUpdate(p, 'solved')}
                                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 transition-all cursor-pointer flex items-center gap-1"
                              >
                                <Check size={13} weight="bold" />
                                <span>Mark Solved</span>
                              </button>

                              <a
                                href={p.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => {
                                  if (p.status === 'todo') {
                                    handlePracticeStatusUpdate(p, 'attempted');
                                  }
                                }}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono flex items-center gap-1 transition-all cursor-pointer shadow-sm"
                              >
                                <span>Solve</span>
                                <ArrowSquareOut size={13} weight="bold" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="py-16 text-center space-y-2 bg-[#0d1117] rounded-xl border border-[#2d3748]">
                      <CheckCircle size={32} className="mx-auto text-emerald-400" />
                      <h4 className="text-sm font-bold text-slate-200">All caught up on this topic!</h4>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        You have solved all problems matching this filter or there are no unsolved questions left in this queue.
                      </p>
                      <div className="pt-2">
                        <button
                          onClick={() => setPracticeViewTab('log')}
                          className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30 transition-all cursor-pointer"
                        >
                          View Your Solved Questions Log →
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                /* TAB 2: DEDICATED SOLVED LOG */
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-[#0d1117] border border-[#2d3748] flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        <CheckCircle size={16} weight="fill" className="text-emerald-400" />
                        <span>Solved Problem History & Practice Log</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Complete audit log of all questions you've conquered with solve timestamps and revision notes.
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="px-3 py-1.5 rounded-xl bg-[#161b22] border border-[#2d3748] text-xs font-mono">
                        <span className="text-slate-400">Total Conquered: </span>
                        <span className="text-emerald-400 font-bold">{practiceLogSummary?.totalSolved || practiceLog.length}</span>
                      </div>

                      <button
                        onClick={triggerProfileSync}
                        disabled={isSyncingProfile}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-600/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-600/30 transition-all cursor-pointer"
                      >
                        <ArrowsClockwise size={14} className={isSyncingProfile ? 'animate-spin' : ''} />
                        <span>Sync LeetCode</span>
                      </button>
                    </div>
                  </div>

                  <div className="relative">
                    <input
                      type="text"
                      value={logSearchQuery}
                      onChange={e => setLogSearchQuery(e.target.value)}
                      placeholder="Search solved log by title, problem number, or your approach notes..."
                      className="w-full bg-[#0d1117] border border-[#2d3748] rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
                    />
                    <MagnifyingGlass size={15} className="absolute left-3 top-2.5 text-slate-500" />
                  </div>

                  {isLoadingPracticeLog ? (
                    <div className="py-16 flex flex-col items-center justify-center gap-2">
                      <CircleNotch size={26} className="animate-spin text-emerald-400" />
                      <span className="text-xs text-slate-400 font-mono">Loading solved records...</span>
                    </div>
                  ) : practiceLog.length > 0 ? (
                    <div className="overflow-x-auto rounded-xl border border-[#2d3748] bg-[#0d1117]">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="text-slate-400 border-b border-[#2d3748] font-mono text-[11px] bg-[#161b22]">
                            <th className="py-3 px-3.5">Problem</th>
                            <th className="py-3 px-3">Difficulty</th>
                            <th className="py-3 px-3">Topic</th>
                            <th className="py-3 px-3">Sheets & Companies</th>
                            <th className="py-3 px-3">Solved At</th>
                            <th className="py-3 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#2d3748]/50 text-slate-300">
                          {practiceLog.map(record => {
                            const dColor = DIFFICULTY_COLORS[record.difficulty] || DIFFICULTY_COLORS.Medium;
                            const formattedDate = record.solvedAt
                              ? new Date(record.solvedAt).toLocaleDateString('en-US', {
                                  year: 'numeric',
                                  month: 'short',
                                  day: 'numeric',
                                })
                              : 'Recently';

                            return (
                              <tr key={record._id || record.titleSlug} className="hover:bg-slate-800/30 transition-colors">
                                <td className="py-3 px-3.5">
                                  <div className="font-medium text-slate-100 flex items-center gap-1.5">
                                    {record.problemId && (
                                      <span className="font-mono text-slate-500 font-bold">#{record.problemId}</span>
                                    )}
                                    <span>{record.title}</span>
                                  </div>
                                  {record.notes && (
                                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-1 italic">
                                      📝 {record.notes}
                                    </p>
                                  )}
                                </td>
                                <td className="py-3 px-3">
                                  <span
                                    className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase font-mono"
                                    style={{ color: dColor.color, background: dColor.bg, border: `1px solid ${dColor.border}` }}
                                  >
                                    {record.difficulty}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-slate-300 capitalize font-mono text-[11px]">
                                  {record.topic}
                                </td>
                                <td className="py-3 px-3">
                                  <div className="flex items-center gap-1 flex-wrap">
                                    {record.sheets?.map(s => (
                                      <span key={s} className="px-1.5 py-0.2 rounded text-[10px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                                        {s}
                                      </span>
                                    ))}
                                    {record.companies?.slice(0, 2).map(c => (
                                      <span key={c} className="px-1.5 py-0.2 rounded text-[10px] bg-slate-800 text-slate-400">
                                        {c}
                                      </span>
                                    ))}
                                  </div>
                                </td>
                                <td className="py-3 px-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                                  {formattedDate}
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <a
                                      href={`https://leetcode.com/problems/${record.titleSlug}/`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 font-mono text-[11px] font-semibold"
                                      title="Revisit on LeetCode"
                                    >
                                      <span>Revisit</span>
                                      <ArrowSquareOut size={12} />
                                    </a>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="py-16 text-center space-y-2 bg-[#0d1117] rounded-xl border border-[#2d3748]">
                      <Clock size={32} className="mx-auto text-slate-500" />
                      <h4 className="text-sm font-bold text-slate-200">No solved records in this filter yet</h4>
                      <p className="text-xs text-slate-400 max-w-sm mx-auto">
                        Mark problems as solved in the Unsolved Queue or sync with your connected LeetCode account.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* DAILY CHALLENGE HISTORY EXPANDABLE TABLE */}
            <div className="rounded-2xl p-5 md:p-6 bg-[#161b22] border border-[#2d3748] space-y-4 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#2d3748]">
                <div className="flex items-center gap-2">
                  <CalendarCheck size={20} className="text-indigo-400" />
                  <h3 className="text-base font-bold text-slate-100">Daily Challenge History</h3>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex rounded-lg p-1 bg-[#0d1117] border border-[#2d3748]">
                    {(['all', 'solved', 'attempted', 'not-started'] as const).map(f => (
                      <button
                        key={f}
                        onClick={() => setHistoryFilter(f)}
                        className="px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer capitalize"
                        style={{
                          background: historyFilter === f ? '#6366f1' : 'transparent',
                          color: historyFilter === f ? '#fff' : '#94a3b8',
                        }}
                      >
                        {f === 'not-started' ? 'Unsolved' : f}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setShowHistoryModal(true)}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold px-2 py-1 cursor-pointer"
                  >
                    View Full History →
                  </button>
                </div>
              </div>

              {isLoadingHistory ? (
                <div className="py-8 text-center text-xs text-slate-500 font-mono">
                  Loading daily records...
                </div>
              ) : filteredHistory.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-slate-400 border-b border-[#2d3748] font-mono text-[11px]">
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Problem</th>
                        <th className="py-2.5 px-3">Difficulty</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2d3748]/50 text-slate-300">
                      {filteredHistory.slice(0, 8).map((r: LeetCodeDailyRecord) => {
                        const dColor = DIFFICULTY_COLORS[r.difficulty] || DIFFICULTY_COLORS.Medium;
                        return (
                          <tr key={r.id || r._id || r.date} className="hover:bg-slate-800/30 transition-colors">
                            <td className="py-2.5 px-3 font-mono text-slate-400">{r.date}</td>
                            <td className="py-2.5 px-3 font-medium text-slate-200">
                              {r.problemNumber && <span className="text-slate-500 mr-1.5 font-mono">#{r.problemNumber}</span>}
                              {r.title}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className="px-2 py-0.5 rounded text-[11px] font-semibold"
                                style={{ color: dColor.color, background: dColor.bg }}
                              >
                                {r.difficulty}
                              </span>
                            </td>
                            <td className="py-2.5 px-3">
                              {r.status === 'solved' ? (
                                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                                  <CheckCircle size={14} weight="fill" />
                                  <span>Solved</span>
                                </span>
                              ) : r.status === 'attempted' ? (
                                <span className="inline-flex items-center gap-1 text-amber-400 font-semibold">
                                  <Clock size={14} weight="bold" />
                                  <span>Attempted</span>
                                </span>
                              ) : (
                                <span className="text-slate-500">Not Started</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <a
                                href={`https://leetcode.com/problems/${r.titleSlug || ''}/`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-amber-400 hover:text-amber-300 inline-flex items-center gap-1 font-mono text-[11px]"
                              >
                                <span>Solve</span>
                                <ArrowSquareOut size={12} />
                              </a>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-8 text-center text-xs text-slate-500">
                  No history records found for this filter.
                </div>
              )}
            </div>
          </motion.div>
        ) : (
          /* ========================================================
             VIEW 2: SDE & ONLINE ASSESSMENT (OA) PLACEMENT HUB (SLIDABLE FULL VIEW)
             ======================================================== */
          <motion.div
            key="prep-guide-view"
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 30 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="space-y-6"
          >
            {/* Top Navigation & Breadcrumb Banner */}
            <div className="rounded-2xl p-5 bg-[#161b22] border border-[#2d3748] flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setActiveMainView('practice')}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 transition-all cursor-pointer shadow-sm group"
                  title="Return to DSA Practice Queue"
                >
                  <ArrowLeft size={14} className="group-hover:-translate-x-0.5 transition-transform" />
                  <span>Back to DSA Practice</span>
                </button>

                <div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 font-mono">
                    <span>LeetCode Module</span>
                    <CaretRight size={12} />
                    <span className="text-indigo-400 font-semibold">SDE & OA Placement Hub</span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-100 mt-0.5">
                    SDE Placement & Online Assessment (OA) Roadmap
                  </h2>
                </div>
              </div>

              {/* Sub-Tabs Selector inside Prep Hub */}
              <div className="flex rounded-xl p-1 bg-[#0d1117] border border-[#2d3748] self-start md:self-auto flex-wrap">
                {[
                  { id: 'sheets', label: 'Curated Sheets', icon: BookOpen },
                  { id: 'oa', label: 'OA Playbook', icon: Code },
                  { id: 'interview', label: 'FAANG Interview Strategy', icon: Buildings },
                ].map(tab => {
                  const Icon = tab.icon;
                  const isActive = prepGuideTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => setPrepGuideTab(tab.id as any)}
                      className={`py-1.5 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                        isActive ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Icon size={14} weight={isActive ? 'bold' : 'regular'} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* TAB CONTENTS (FULL WIDTH, NO CRAMPED SCROLLING) */}
            {isLoadingPrepGuide ? (
              <div className="py-24 flex flex-col items-center justify-center gap-3 bg-[#161b22] rounded-2xl border border-[#2d3748]">
                <CircleNotch size={32} className="animate-spin text-indigo-400" />
                <span className="text-xs text-slate-400 font-mono">Loading SDE placement guides and sheet metadata...</span>
              </div>
            ) : prepGuideData ? (
              <div className="space-y-6">
                {/* 1. CURATED SHEETS TAB */}
                {prepGuideTab === 'sheets' && (
                  <div className="space-y-6">
                    {/* C++ & STL Prerequisite Hero Card */}
                    {prepGuideData.cppCourse && (
                      <div
                        className="rounded-2xl p-6 border space-y-4 shadow-md relative overflow-hidden"
                        style={{
                          background: 'linear-gradient(135deg, #1e1b4b 0%, #161b22 100%)',
                          borderColor: 'rgba(99, 102, 241, 0.45)',
                        }}
                      >
                        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                          <div className="space-y-1.5 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 font-mono">
                                Step 0: Language Prerequisite for Beginners
                              </span>
                              <span className="text-xs text-indigo-300 font-mono">Duration: {prepGuideData.cppCourse.idealDuration}</span>
                              <span className="text-xs text-slate-400 font-mono">by {prepGuideData.cppCourse.author}</span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                              <span>{prepGuideData.cppCourse.title}</span>
                            </h3>
                            <p className="text-xs text-slate-300 leading-relaxed max-w-3xl">
                              {prepGuideData.cppCourse.description}
                            </p>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex items-center gap-2.5 flex-wrap self-start lg:self-auto">
                            <a
                              href={prepGuideData.cppCourse.courseUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 font-mono flex items-center gap-1.5 transition-all shadow-[0_0_15px_rgba(245,158,11,0.25)] cursor-pointer"
                            >
                              <span>Complete C++ Course</span>
                              <ArrowSquareOut size={14} weight="bold" />
                            </a>

                            <a
                              href={prepGuideData.cppCourse.stlGuideUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-indigo-600/30 hover:bg-indigo-600/40 text-indigo-200 border border-indigo-500/40 font-mono flex items-center gap-1.5 transition-all cursor-pointer"
                            >
                              <span>C++ STL Guide</span>
                              <ArrowSquareOut size={14} />
                            </a>

                            {prepGuideData.cppCourse.youtubeChannelUrl && (
                              <a
                                href={prepGuideData.cppCourse.youtubeChannelUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-2.5 rounded-xl text-xs font-medium bg-slate-800/80 hover:bg-slate-800 text-slate-300 border border-slate-700 flex items-center gap-1.5 transition-all"
                              >
                                <span>takeUforward Channel</span>
                                <ArrowSquareOut size={13} />
                              </a>
                            )}
                          </div>
                        </div>

                        {/* Modules Breakdown */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 pt-2 border-t border-slate-800/80">
                          {prepGuideData.cppCourse.modules.map((mod, mIdx) => (
                            <div key={mIdx} className="p-2.5 rounded-xl bg-[#0d1117]/80 border border-slate-800 space-y-1">
                              <div className="text-[11px] font-bold text-indigo-300 font-mono">{mod.name}</div>
                              <div className="text-[11px] text-slate-400 leading-tight">{mod.details}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/25 flex items-center justify-between gap-4 flex-wrap">
                      <div className="text-xs text-indigo-200">
                        Top industry sheets tested by millions of candidates for campus and off-campus placements. Choose a sheet to view its roadmap or practice directly in EduTrack.
                      </div>
                      <div className="text-[11px] font-mono text-indigo-300">
                        {prepGuideData.sheets.length} Industry Sheets Curated
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {prepGuideData.sheets.map(sheet => (
                        <div
                          key={sheet.id}
                          className="p-6 rounded-2xl bg-[#161b22] border border-[#2d3748] space-y-4 hover:border-slate-600 transition-all shadow-sm flex flex-col justify-between"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                                  <span>{sheet.name}</span>
                                </h3>
                                <div className="text-xs text-indigo-400 font-mono mt-0.5">by {sheet.author}</div>
                              </div>
                              <span className="px-3 py-1 rounded-lg text-xs font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30 whitespace-nowrap">
                                {sheet.count}
                              </span>
                            </div>

                            <p className="text-xs text-slate-300 leading-relaxed">
                              {sheet.description}
                            </p>

                            <div className="text-xs space-y-1.5 bg-[#0d1117] p-3.5 rounded-xl border border-slate-800">
                              <div>
                                <span className="text-slate-400 font-semibold">Best For: </span>
                                <span className="text-slate-200">{sheet.bestFor}</span>
                              </div>
                              <div className="flex items-center gap-2 pt-1 font-mono text-[11px]">
                                <span className="text-slate-400">Target Timeline:</span>
                                <span className="text-emerald-400 font-bold">{sheet.idealDuration}</span>
                              </div>
                            </div>

                            <div className="space-y-1.5 pt-1">
                              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider font-mono">
                                Highlights & Advantages:
                              </div>
                              <ul className="space-y-1">
                                {sheet.features.map((feat, fIdx) => (
                                  <li key={fIdx} className="text-xs text-slate-300 flex items-start gap-2">
                                    <span className="text-emerald-400 font-bold">•</span>
                                    <span>{feat}</span>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>

                          {/* Action Buttons: Direct Official Link & Practice in Tracker */}
                          <div className="pt-3 border-t border-[#2d3748] flex items-center justify-between gap-2 flex-wrap">
                            {/* Official External Link */}
                            {sheet.url ? (
                              <a
                                href={sheet.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-3 py-2 rounded-xl text-xs font-semibold bg-[#0d1117] text-slate-300 hover:text-amber-300 border border-[#2d3748] hover:border-amber-500/40 transition-all flex items-center gap-1.5"
                              >
                                <span>Official Sheet Website</span>
                                <ArrowSquareOut size={13} />
                              </a>
                            ) : null}

                            {/* Practice in EduTrack Tracker */}
                            <button
                              onClick={() => handlePracticeSheet(sheet.practiceFilter || sheet.name, sheet.name)}
                              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white transition-all cursor-pointer flex items-center gap-1.5 shadow-sm"
                            >
                              <span>Practice in DSA Tracker</span>
                              <CaretRight size={13} weight="bold" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2. ONLINE ASSESSMENT (OA) PLAYBOOK TAB */}
                {prepGuideTab === 'oa' && (
                  <div className="space-y-6">
                    <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-xs text-indigo-200 leading-relaxed">
                      {prepGuideData.onlineAssessmentPlaybook.overview}
                    </div>

                    {/* Platforms Breakdown */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wide font-mono">
                        Platform Structure & Scoring Tactics
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {prepGuideData.onlineAssessmentPlaybook.platforms.map((plat, pIdx) => (
                          <div key={pIdx} className="p-5 rounded-2xl bg-[#161b22] border border-[#2d3748] space-y-3 shadow-sm">
                            <div className="text-sm font-bold text-amber-300">{plat.name}</div>
                            <div className="text-xs text-slate-400 font-mono">{plat.format}</div>
                            <ul className="space-y-1.5 text-xs text-slate-300">
                              {plat.questionProfile.map((qp, qIdx) => (
                                <li key={qIdx} className="flex items-start gap-1.5">
                                  <span className="text-indigo-400">▸</span>
                                  <span>{qp}</span>
                                </li>
                              ))}
                            </ul>
                            <div className="p-3 rounded-xl bg-[#0d1117] border border-amber-500/20 text-xs text-amber-200">
                              <strong>Strategy: </strong> {plat.proTip}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Time Complexity Rules Table */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wide font-mono">
                        Input Size (N) to Algorithm Cheat Sheet
                      </h3>
                      <div className="overflow-x-auto rounded-xl border border-[#2d3748] bg-[#161b22]">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-[#0d1117] text-slate-400 font-mono text-[11px] border-b border-[#2d3748]">
                            <tr>
                              <th className="py-3 px-4">Input Constraint (N)</th>
                              <th className="py-3 px-4">Expected Time Complexity</th>
                              <th className="py-3 px-4">Applicable Algorithmic Techniques</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#2d3748]/50 text-slate-300 font-mono text-[11px]">
                            {prepGuideData.onlineAssessmentPlaybook.timeComplexityRules.map((tc, tcIdx) => (
                              <tr key={tcIdx} className="hover:bg-slate-800/30">
                                <td className="py-3 px-4 text-amber-300 font-bold">{tc.constraint}</td>
                                <td className="py-3 px-4 text-emerald-400 font-bold">{tc.expectedComplexity}</td>
                                <td className="py-3 px-4 font-sans text-xs text-slate-200">{tc.technique}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Hidden Edge Cases Checklist */}
                    <div className="p-5 rounded-2xl bg-[#161b22] border border-[#2d3748] space-y-3 shadow-sm">
                      <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        <WarningCircle size={18} className="text-amber-400" />
                        <span>Hidden Edge Cases Checklist (Check Before Submitting):</span>
                      </h3>
                      <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs text-slate-300 pt-1">
                        {prepGuideData.onlineAssessmentPlaybook.hiddenEdgeCasesChecklist.map((ec, ecIdx) => (
                          <li key={ecIdx} className="flex items-start gap-2.5 bg-[#0d1117] p-3 rounded-xl border border-slate-800">
                            <span className="text-rose-400 font-bold">⚠️</span>
                            <span>{ec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* 3. TECHNICAL INTERVIEW BLUEPRINT TAB */}
                {prepGuideTab === 'interview' && (
                  <div className="space-y-6">
                    {/* 45-Minute Roadmap */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wide font-mono">
                        45-Minute Coding Round Step-by-Step Blueprint
                      </h3>
                      <div className="space-y-3">
                        {prepGuideData.interviewPlaybook.structure.map((stage, sIdx) => (
                          <div
                            key={sIdx}
                            className="p-5 rounded-2xl bg-[#161b22] border border-[#2d3748] flex flex-col sm:flex-row sm:items-start gap-4 shadow-sm"
                          >
                            <div className="px-3 py-1.5 rounded-lg bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-xs font-mono font-bold whitespace-nowrap self-start">
                              {stage.timeSlot}
                            </div>
                            <div className="space-y-1">
                              <h4 className="text-sm font-bold text-slate-100">{stage.stage}</h4>
                              <p className="text-xs text-slate-300 leading-relaxed">{stage.whatToDo}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* STAR Behavioral Method */}
                    <div className="p-5 rounded-2xl bg-[#161b22] border border-[#2d3748] space-y-4 shadow-sm">
                      <div className="flex items-center gap-2">
                        <Sparkle size={20} weight="fill" className="text-amber-400" />
                        <h3 className="text-sm font-bold text-slate-200">
                          STAR Method for Amazon Leadership Principles & Behavioral Rounds
                        </h3>
                      </div>
                      <p className="text-xs text-slate-400">
                        Top companies evaluate how you work with peers, handle conflict, and take ownership. Structure every story using STAR:
                      </p>
                      <ul className="space-y-2.5 text-xs text-slate-300">
                        {prepGuideData.interviewPlaybook.starMethodForBehavioral.guidelines.map((g, gIdx) => (
                          <li key={gIdx} className="p-3 rounded-xl bg-[#0d1117] border border-slate-800 flex items-start gap-2.5">
                            <span className="text-indigo-400 font-bold">★</span>
                            <span>{g}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                {/* Bottom Back Button */}
                <div className="pt-4 flex items-center justify-between border-t border-[#2d3748]">
                  <button
                    onClick={() => setActiveMainView('practice')}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-2 transition-all cursor-pointer"
                  >
                    <ArrowLeft size={14} />
                    <span>← Return to DSA Practice Queue</span>
                  </button>

                  <div className="text-[11px] text-slate-500 font-mono">
                    Target: SDE-1 / SDE-2 at FAANG & Top MNCs
                  </div>
                </div>
              </div>
            ) : null}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========================================================
          MODAL: WRITE APPROACH NOTES FOR PROBLEM
          ======================================================== */}
      <AnimatePresence>
        {activeNoteProblem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg rounded-2xl p-6 bg-[#161b22] border border-[#2d3748] space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#2d3748]">
                <div>
                  <h3 className="text-sm font-bold text-slate-100 flex items-center gap-2">
                    <NotePencil size={18} className="text-amber-400" />
                    <span>Approach Notes: {activeNoteProblem.title}</span>
                  </h3>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    Topic: {activeNoteProblem.topic} • {activeNoteProblem.difficulty}
                  </div>
                </div>
                <button
                  onClick={() => setActiveNoteProblem(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3">
                <p className="text-xs text-slate-400">
                  Document your key intuition, time complexity (e.g. O(N)), space complexity, and any edge-case pitfalls for revision before interviews.
                </p>

                <textarea
                  rows={6}
                  value={problemNoteText}
                  onChange={e => setProblemNoteText(e.target.value)}
                  placeholder="e.g. Pattern: Monotonic decreasing stack. Push indices. When current > stack top, pop and compute span. Time: O(N), Space: O(N)."
                  className="w-full rounded-xl p-3 text-xs bg-[#0d1117] border border-[#2d3748] focus:border-indigo-400 text-slate-100 outline-none font-mono resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  onClick={() => setActiveNoteProblem(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSaveNotes}
                  disabled={isSavingNote}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white cursor-pointer transition-all shadow-sm"
                >
                  {isSavingNote ? 'Saving...' : 'Save Notes'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================
          MODAL: CONNECT LEETCODE ACCOUNT
          ======================================================== */}
      <AnimatePresence>
        {showConnectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md rounded-2xl p-6 bg-[#161b22] border border-[#2d3748] space-y-4 shadow-xl"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#2d3748]">
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <Code size={20} className="text-amber-400" />
                  <span>Connect LeetCode Account</span>
                </h3>
                <button
                  onClick={() => setShowConnectModal(false)}
                  className="text-slate-400 hover:text-white text-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleConnect} className="space-y-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">LeetCode Username</label>
                  <input
                    type="text"
                    value={connectInput}
                    onChange={e => setConnectInput(e.target.value)}
                    placeholder="e.g. touristhk, neal_wu"
                    autoFocus
                    className="w-full rounded-xl px-3.5 py-2.5 text-xs bg-[#0d1117] border border-[#2d3748] focus:border-amber-400 text-slate-100 outline-none font-mono"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Your public problem counts, streaks, and global ranking will be synced automatically.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowConnectModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isConnecting}
                    className="px-4 py-2 rounded-xl text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer transition-all flex items-center gap-1.5 shadow-sm"
                  >
                    {isConnecting ? <CircleNotch size={14} className="animate-spin" /> : null}
                    <span>{isConnecting ? 'Verifying...' : 'Link Account'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ========================================================
          MODAL: VIEW FULL DAILY HISTORY
          ======================================================== */}
      <AnimatePresence>
        {showHistoryModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-3xl max-h-[80vh] overflow-y-auto rounded-2xl p-6 bg-[#161b22] border border-[#2d3748] space-y-4 shadow-2xl scrollbar-thin scrollbar-thumb-slate-700"
            >
              <div className="flex items-center justify-between pb-3 border-b border-[#2d3748]">
                <h3 className="text-base font-bold text-slate-100 flex items-center gap-2">
                  <CalendarCheck size={20} className="text-indigo-400" />
                  <span>Full Daily Problem History</span>
                </h3>
                <button
                  onClick={() => setShowHistoryModal(false)}
                  className="text-slate-400 hover:text-white text-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {history?.records && history.records.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="text-slate-400 border-b border-[#2d3748] font-mono text-[11px]">
                        <th className="py-2.5 px-3">Date</th>
                        <th className="py-2.5 px-3">Problem</th>
                        <th className="py-2.5 px-3">Difficulty</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Link</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2d3748]/50 text-slate-300">
                      {history.records.map((r: LeetCodeDailyRecord) => {
                        const dColor = DIFFICULTY_COLORS[r.difficulty] || DIFFICULTY_COLORS.Medium;
                        return (
                          <tr key={r.id || r._id || r.date} className="hover:bg-slate-800/30">
                            <td className="py-2.5 px-3 font-mono text-slate-400">{r.date}</td>
                            <td className="py-2.5 px-3 font-medium text-slate-200">
                              {r.problemNumber && <span className="text-slate-500 mr-1.5 font-mono">#{r.problemNumber}</span>}
                              {r.title}
                            </td>
                            <td className="py-2.5 px-3">
                              <span
                                className="px-2 py-0.5 rounded text-[11px] font-semibold"
                                style={{ color: dColor.color, background: dColor.bg }}
                              >
                                {r.difficulty}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 capitalize">
                              {r.status === 'solved' ? (
                                <span className="text-emerald-400 font-semibold flex items-center gap-1">
                                  <CheckCircle size={14} weight="fill" /> Solved
                                </span>
                              ) : r.status === 'attempted' ? (
                                <span className="text-amber-400 font-semibold flex items-center gap-1">
                                  <Clock size={14} weight="bold" /> Attempted
                                </span>
                              ) : (
                                <span className="text-slate-500">Not Started</span>
                              )}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <a
                                href={`https://leetcode.com/problems/${r.titleSlug || ''}/`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-amber-400 hover:text-amber-300 font-mono text-[11px]"
                              >
                                Solve →
                              </a>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-12 text-center text-xs text-slate-500">
                  No daily history records logged yet.
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
