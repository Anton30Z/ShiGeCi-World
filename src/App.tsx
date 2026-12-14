import {phrases,isPhrase} from './world/missions';
import { ArrowLeft, Moon, Settings, Sun, UserRound, WifiOff, X } from 'lucide-react';
import { World, Mark } from './world/World';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AccountPanel } from './components/AccountPanel';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PWAInstallButton } from './components/PWAInstallButton';
const QuizSession = React.lazy(() => import('./components/QuizSession').then(m => ({ default: m.QuizSession })));
const SettingsView = React.lazy(() => import('./components/SettingsView').then(m => ({ default: m.SettingsView })));
const StudySession = React.lazy(() => import('./components/StudySession').then(m => ({ default: m.StudySession })));
const TonesTrainerView = React.lazy(() => import('./components/TonesTrainerView').then(m => ({ default: m.TonesTrainerView })));
const TopicsView = React.lazy(() => import('./components/TopicsView').then(m => ({ default: m.TopicsView })));
const VocabularyView = React.lazy(() => import('./components/VocabularyView').then(m => ({ default: m.VocabularyView })));
const WritingStudioView = React.lazy(() => import('./components/WritingStudioView').then(m => ({ default: m.WritingStudioView })));

const CardLabView = React.lazy(() =>
  import('./components/cardlab/CardLabView').then((m) => ({ default: m.CardLabView }))
);
const ActiveGameHost = React.lazy(() => import('./components/games/ActiveGameHost').then(m => ({ default: m.ActiveGameHost })));
import type { ActiveGameId } from './components/games/GamesSection';
import { RADICAL_BRICK_WORDS } from './data/radicalsCurriculum';
import { STARTER_HSK1_WORDS } from './data/starterHsk1';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { getTranslations } from './i18n/translations';
import {
  applyGrade,
  buildDailySessionQueue,
  getOrCreateCard,
  getWordLearningStatus,
  isCardDue,
  scheduleBatchResults,
  State,
  type BatchScheduleEntry,
  type Grade,
  type StudyQueueItem,
} from './services/fsrsEngine';
import { loadHskLevels } from './services/hskLoader';
import {LearningSync,type Learning} from './services/learningSync';
import { api, type AccountState } from './services/socialAccess';
import {
  createBackupPayload,
  DEFAULT_DAILY_STATS,
  getLocalDateString,
  getYesterdayDateString,
  hydrateCardDates,
  currentStats,
  loadCustomWords,
  loadDailyStats,
  loadProgress,
  loadSettings,
  parseBackupPayload,
  saveCustomWords,
  saveLearningState,
  saveSettings,
} from './services/storage';
import { prewarmSpeechEngine, speakEnglish, speakMandarin } from './services/tts';
import type {
  AppSettings,
  DailyStats,
  HskLevel,
  NavTab,
  VocabWord,
  WordProgress,
} from './types/vocab';
import { stripPinyinTones } from './utils/tones';
import { classifyWordTopic } from './utils/topics';

interface ToastMessage {
  id: number;
  text: string;
  tone: 'info' | 'warning' | 'success';
}

const SESSION_UI_KEY = 'shigeci_ui_state_v1';
const LEGACY_SESSION_UI_KEY = 'hanziflow_ui_state_v1';

interface SavedUIState {
  sessionKey?: string;
  activeTab: NavTab;
  writingSeedWord: string;
  sessionQueue: StudyQueueItem[] | null;
  quizWords: VocabWord[] | null;
  showTonesTrainer: boolean;
}

function loadSavedUIState(): SavedUIState {
  try {
    const raw =
      sessionStorage.getItem(SESSION_UI_KEY) ?? sessionStorage.getItem(LEGACY_SESSION_UI_KEY);
    if (!raw) {
      return {
        activeTab: 'today',
        writingSeedWord: '永',
        sessionQueue: null,
        quizWords: null,
        showTonesTrainer: false,
      };
    }
    const parsed = JSON.parse(raw) as Partial<SavedUIState>;
    const validTabs: NavTab[] = ['today', 'topics', 'vocabulary', 'writing', 'settings'];
    return {
      activeTab: validTabs.includes(parsed.activeTab as NavTab)
        ? (parsed.activeTab as NavTab)
        : 'today',
      writingSeedWord:
        typeof parsed.writingSeedWord === 'string' && parsed.writingSeedWord
          ? parsed.writingSeedWord
          : '永',
      sessionKey: typeof parsed.sessionKey === 'string' ? parsed.sessionKey : undefined,
      sessionQueue: Array.isArray(parsed.sessionQueue) ? parsed.sessionQueue : null,
      quizWords: Array.isArray(parsed.quizWords) ? parsed.quizWords : null,
      showTonesTrainer: Boolean(parsed.showTonesTrainer),
    };
  } catch {
    return {
      activeTab: 'today',
      writingSeedWord: '永',
      sessionQueue: null,
      quizWords: null,
      showTonesTrainer: false,
    };
  }
}

export default function App() {
  const isOnline = useOnlineStatus();
  const initialUI = useMemo(() => loadSavedUIState(), []);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [dailyStats, setDailyStats] = useState<DailyStats>(() => loadDailyStats());
  const [progressMap, setProgressMap] = useState<Record<string, WordProgress>>(() => loadProgress());
  const [customWords, setCustomWords] = useState<VocabWord[]>(() => loadCustomWords());
  const [account, setAccount] = useState<AccountState | null>(null);
  const [showAccount, setShowAccount] = useState(false);
  const [accountError, setAccountError] = useState('');

  const [activeTab, setActiveTab] = useState<NavTab>(initialUI.activeTab);
  const [sessionKey, setSessionKey] = useState(() => initialUI.sessionKey ??
    `shigeci_session_pos_${(initialUI.sessionQueue ?? []).slice(0, 3).map(q => q.word.id).join('_')}_${initialUI.sessionQueue?.length ?? 0}`);
  const [saveFailed, setSaveFailed] = useState(false);
  const [sessionQueue, setSessionQueue] = useState<StudyQueueItem[] | null>(initialUI.sessionQueue);
  const [quizWords, setQuizWords] = useState<VocabWord[] | null>(initialUI.quizWords);
  const [showTonesTrainer, setShowTonesTrainer] = useState<boolean>(initialUI.showTonesTrainer);
  const [showCardLab, setShowCardLab] = useState<boolean>(() => {
    try {
      return new URLSearchParams(window.location.search).get('lab') === '1';
    } catch {
      return false;
    }
  });
  const [activeGame, setActiveGame] = useState<ActiveGameId | null>(null);
  const [writingSeedWord, setWritingSeedWord] = useState<string>(initialUI.writingSeedWord);

  const [levelWords, setLevelWords] = useState<VocabWord[]>(STARTER_HSK1_WORDS);
  const [levelLoadError, setLevelLoadError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const fetchSeqRef = useRef(0);
  const accountIdRef = useRef<string | null>(null);
  const firstRefresh = useRef(true);
  const sync=useRef<LearningSync|null>(null);
  const [syncStatus,reportSync]=useState('');
  const requestNo=useRef(0);
  const applyLearning=useCallback((data:Learning)=>{
    setProgressMap(data.progress);setDailyStats(data.dailyStats);setCustomWords(data.customWords);
  },[]);

  const t = useMemo(() => getTranslations(settings.language), [settings.language]);

  useEffect(() => {
    prewarmSpeechEngine();
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem(
        SESSION_UI_KEY,
        JSON.stringify({
          activeTab,
          writingSeedWord,
          sessionKey,
          sessionQueue,
          quizWords,
          showTonesTrainer,
        })
      );
    } catch {
      // Ignore sessionStorage quota errors
    }
  }, [activeTab, writingSeedWord, sessionKey, sessionQueue, quizWords, showTonesTrainer]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'info') => {
    setToast({ id: Date.now(), text, tone });
  }, []);

  const refreshAccount = useCallback(async () => {
    const seq=++requestNo.current;
    try {
      const next = await api<AccountState>('/me');
      if(seq!==requestNo.current)return;
      const userId = next.user?.id ?? null;
      const ownerKey = 'world_learning_owner';
      const previous = firstRefresh.current ? localStorage.getItem(ownerKey) : accountIdRef.current;
      if (userId !== accountIdRef.current || userId !== previous) {
        if(sync.current)sync.current.active=false;
        sync.current=null;reportSync('');
        if (userId !== previous) {
          setSessionQueue(null);
          setQuizWords(null);
        }
        if (next.user) {
          const channel=new LearningSync(next.user.id,reportSync);
          const data=await channel.start({progress:loadProgress(), dailyStats:loadDailyStats(), customWords:loadCustomWords()},
            !previous&&!localStorage.getItem('shigeci_migrated_account_v1'));
          if(!data||seq!==requestNo.current)return;
          sync.current=channel;
          applyLearning(data);
          localStorage.setItem('shigeci_migrated_account_v1',next.user.id);
          localStorage.setItem(ownerKey, next.user.id);
        } else {
          localStorage.removeItem(ownerKey);
          setProgressMap({});
          setDailyStats({ ...DEFAULT_DAILY_STATS, date: getLocalDateString() });
          setCustomWords([]);
        }
        accountIdRef.current = userId;
      }
      if(sync.current?.owner===userId)void sync.current?.retry();
      firstRefresh.current = false;
      setAccount(next);
      setAccountError('');
    } catch (error) {
      if(seq!==requestNo.current)return;
      if(firstRefresh.current&&!sync.current){
        const owner=localStorage.getItem('world_learning_owner');
        if(owner){
          const channel=new LearningSync(owner,reportSync);
          applyLearning(channel.resumeLocal({progress:loadProgress(),dailyStats:loadDailyStats(),customWords:loadCustomWords()}));
          sync.current=channel;
        }
      }
      setAccountError(error instanceof Error ? error.message : 'Сервер недоступен');
    }
  }, [applyLearning]);

  useEffect(() => { void refreshAccount(); }, [refreshAccount]);
  useEffect(() => {
    const timer = window.setInterval(() => void refreshAccount(), 60_000);
    const onVisible = () => { if (document.visibilityState === 'visible') void refreshAccount(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', onVisible); };
  }, [refreshAccount]);

  useEffect(() => {
    if(firstRefresh.current||sync.current?.owner===account?.user?.id)sync.current?.stage({progress:progressMap,dailyStats,customWords});
  }, [progressMap,dailyStats,customWords,account?.user?.id]);
  useEffect(()=>{
    const online=()=>void refreshAccount();
    window.addEventListener('online',online);
    return ()=>window.removeEventListener('online',online);
  },[refreshAccount]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Sync Tailwind .dark class and document lang attribute
  useEffect(() => {
    const root = document.documentElement;
    root.lang = settings.language;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveSettings(settings);
  }, [settings]);

  // Persist state slices
  useEffect(() => {
    setSaveFailed(!saveLearningState(progressMap, dailyStats));
  }, [progressMap, dailyStats]);

  useEffect(() => {
    saveCustomWords(customWords);
  }, [customWords]);

  // Fetch / load HSK wordlists when activeHskLevels changes
  const fetchLevels = useCallback(async (levels: HskLevel[], forceRefresh = false) => {
    const seq = ++fetchSeqRef.current;
    if (levels.length === 0) {
      setLevelWords([]);
      setLevelLoadError(null);
      return;
    }

    setLevelLoadError(null);
    const result = await loadHskLevels(levels, forceRefresh);
    if (seq !== fetchSeqRef.current) return;

    const loadedIds = new Set(result.words.map((word) => word.id));
    setLevelWords(levels.includes(1)
      ? [...result.words, ...STARTER_HSK1_WORDS.filter((word) => !loadedIds.has(word.id))]
      : result.words);
    if (result.error) {
      setLevelLoadError(result.error);
    }
  }, []);

  const effectiveLevels:HskLevel[]=account?.user?settings.activeHskLevels:[1];
  const levelsKey = effectiveLevels.join(',');

  useEffect(() => {
    fetchLevels(effectiveLevels, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelsKey, fetchLevels]);

  const handleUpdateSettings = useCallback((partial: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const handleToggleLevel = useCallback((level: HskLevel) => {
    if(!account?.user){
      showToast(settings.language==='ru'?'Гостю доступны 30 слов HSK 1. Для смены уровня войдите в аккаунт.':'Guests can study 30 HSK 1 words. Sign in to change levels.','info');
      return;
    }
    setSettings((prev) => {
      const exists = prev.activeHskLevels.includes(level);
      const nextLevels = exists
        ? prev.activeHskLevels.filter((l) => l !== level)
        : [...prev.activeHskLevels, level].sort((a, b) => a - b);
      return { ...prev, activeHskLevels: nextLevels };
    });
  }, [account?.user,settings.language,showToast]);

  const handleSpeak = useCallback(
    async (text: string, rate?: number, overrideVoiceURI?: string) => {
      const res = await speakMandarin(text, rate ?? settings.defaultSpeechRate, {
        voiceMode: overrideVoiceURI !== undefined ? 'auto' : settings.voiceMode,
        voiceGender: settings.voiceGender,
        preferredVoiceURI:
          overrideVoiceURI !== undefined ? overrideVoiceURI : settings.preferredVoiceURI,
      });
      if (!res.ok) {
        const localized =
          res.reason === 'unsupported'
            ? t.toasts.ttsUnsupported
            : res.reason === 'no-local-voice'
              ? t.toasts.noLocalVoice
              : res.reason === 'no-network-voice'
                ? t.toasts.noNetworkVoice
                : res.reason === 'no-zh-voice'
                  ? t.toasts.noZhVoice
                  : t.toasts.ttsError;
        showToast(localized, 'warning');
      }
    },
    [
      settings.defaultSpeechRate,
      settings.voiceMode,
      settings.voiceGender,
      settings.preferredVoiceURI,
      showToast,
      t,
    ]
  );

  const handleSpeakEnglish = useCallback(
    async (text: string, rate?: number) => {
      const res = await speakEnglish(text, rate ?? settings.defaultSpeechRate, {
        voiceMode: settings.voiceMode,
        voiceGender: settings.voiceGender,
      });
      if (!res.ok) {
        const localized =
          res.reason === 'unsupported' ? t.toasts.ttsUnsupported : t.toasts.ttsError;
        showToast(localized, 'warning');
      }
    },
    [settings.defaultSpeechRate, settings.voiceMode, settings.voiceGender, showToast, t]
  );

  // Derived metrics
  const [minute,setMinute]=useState(()=>Math.floor(Date.now()/60000));
  useEffect(()=>{
    const tick=()=>{
      setMinute(Math.floor(Date.now()/60000));
      setDailyStats(prev=>prev.date===getLocalDateString()?prev:currentStats(prev));
    };
    const timer=setInterval(tick,30000);
    window.addEventListener('focus',tick);
    return ()=>{clearInterval(timer);window.removeEventListener('focus',tick);};
  },[]);
  const { dueCount, masteredCount, totalLearnedCount } = useMemo(() => {
    const now = new Date();
    let due = 0;
    let mastered = 0;
    let learned = 0;

    const activeIds=new Set([...levelWords,...customWords,...phrases].map(w=>w.id));
    for (const prog of Object.values(progressMap)) {
      const status = getWordLearningStatus(prog);
      if (status !== 'new') learned++;
      if (status === 'mastered') mastered++;
      if (isCardDue(prog, now) && activeIds.has(prog.wordId)) due++;
    }
    return { dueCount: due, masteredCount: mastered, totalLearnedCount: learned };
  }, [progressMap,levelWords,customWords,minute]);

  const startStudyQueue = useCallback((queue: StudyQueueItem[]) => {
    try {
      if (sessionKey.startsWith('shigeci_session_pos_')) sessionStorage.removeItem(sessionKey);
    } catch { /* The session can still run in memory. */ }
    setSessionKey('shigeci_session_pos_' + Date.now() + '_' + Math.random().toString(36).slice(2));
    setSessionQueue(queue);
  }, [sessionKey]);

  const claimWords = useCallback(async (words: VocabWord[]): Promise<VocabWord[] | null> => {
    if (!words.length) return [];
    const earned=words.filter(w=>isPhrase(w.id));
    words=words.filter(w=>!isPhrase(w.id));
    if(!words.length)return earned;
    if (!account?.user) {
      const starters = new Set(STARTER_HSK1_WORDS.slice(0, 30).map(w => w.id));
      const allowed = words.filter(w => starters.has(w.id));
      if (allowed.length||earned.length) return [...allowed,...earned];
      setShowAccount(true);
      showToast(settings.language === 'ru' ? 'Войдите, чтобы продолжить за пределами стартовой подборки' : 'Sign in to continue beyond the starter set', 'info');
      return null;
    }
    try {
      const result = await api<{ accepted: string[]; used: number; full: boolean }>('/words/claim', 'POST', { ids: words.map((word) => word.id) });
      const accepted = new Set(result.accepted);
      await refreshAccount();
      if (accepted.size < words.length) {
        setShowAccount(true);
        showToast('Бесплатные 30 новых слов открыты. Подтвердите подписки для продолжения.', 'info');
      }
      return [...words.filter((word) => accepted.has(word.id)),...earned];
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Ошибка сервера', 'warning');
      return null;
    }
  }, [account?.user, refreshAccount, showToast, settings.language]);

  const visibleWords = useMemo(() => {
    if (account?.access?.full) return levelWords;
    if(!account?.user){
      const ids=new Set(STARTER_HSK1_WORDS.slice(0,30).map(w=>w.id));
      return levelWords.filter(w=>ids.has(w.id));
    }
    const loadedIds = new Set(levelWords.map((word) => word.id));
    const starterIds = [...new Set([...STARTER_HSK1_WORDS.filter((word) => loadedIds.has(word.id)), ...levelWords].map((word) => word.id))].slice(0, 30);
    const visible = new Set([...starterIds, ...(account?.unlockedIds || []), ...Object.keys(progressMap)]);
    return levelWords.filter((word) => visible.has(word.id));
  }, [account?.user?.id, account?.access?.full, account?.unlockedIds, levelWords, progressMap]);

  const lessonWords=useMemo(()=>[...visibleWords,...phrases.filter(w=>progressMap[w.id])],[visibleWords,progressMap]);
  const handleStartSession = async (extraNew: boolean = false) => {
    const queue = buildDailySessionQueue(
      lessonWords,
      customWords,
      progressMap,
      settings.dailyNewLimit,
      dailyStats.newWordsToday,
      extraNew,
      new Date()
    );

    if (queue.length === 0) {
      if (!account?.access?.full && visibleWords.length && visibleWords.every(w => progressMap[w.id])) {
        setShowAccount(true);
        return;
      }
      showToast(t.toasts.noCardsDue, 'info');
      return;
    }

    const accepted = await claimWords(queue.filter((item) => item.isNew).map((item) => item.word));
    if (accepted === null) return;
    const allowed = new Set(accepted.map((word) => word.id));
    const allowedQueue = queue.filter((item) => !item.isNew || allowed.has(item.word.id));
    if (allowedQueue.length === 0) return;

    setQuizWords(null);
    setShowTonesTrainer(false);
    startStudyQueue(allowedQueue);
    setActiveTab('today');
  };

  const handleStartTopicPack = useCallback(
    async (packWords: VocabWord[]) => {
      if (packWords.length === 0) return;
      const accepted = await claimWords(packWords.filter((word) => !progressMap[word.id]));
      if (accepted === null) return;
      const allowed = new Set(accepted.map((word) => word.id));
      const queue: StudyQueueItem[] = packWords.filter((word) => progressMap[word.id] || allowed.has(word.id)).map((word) => {
        const prog = progressMap[word.id];
        const isNew = !prog || (prog.card.state === State.New && prog.card.reps === 0);
        return { word, isNew };
      });
      setQuizWords(null);
      setShowTonesTrainer(false);
      if (queue.length) startStudyQueue(queue);
      setActiveTab('today');
    },
    [progressMap, startStudyQueue, claimWords]
  );

  const handleStartQuiz = useCallback(async (wordsToQuiz: VocabWord[]) => {
    if (wordsToQuiz.length === 0) return;
    const accepted = await claimWords(wordsToQuiz);
    if (!accepted?.length) return;
    setSessionQueue(null);
    setShowTonesTrainer(false);
    setQuizWords(accepted);
    setActiveTab('today');
  }, [claimWords]);

  const handleStartQuickQuiz = useCallback(() => {
    const queue = buildDailySessionQueue(
      lessonWords,
      customWords,
      progressMap,
      Math.max(5, settings.dailyNewLimit),
      0,
      true,
      new Date()
    );
    const words =
      queue.length > 0
        ? queue.map((q) => q.word).slice(0, settings.dailyNewLimit)
        : [...customWords, ...visibleWords].slice(0, settings.dailyNewLimit);

    if (words.length === 0) {
      showToast(t.toasts.noCardsDue, 'info');
      return;
    }
    handleStartQuiz(words);
  }, [
    visibleWords,lessonWords,
    customWords,
    progressMap,
    settings.dailyNewLimit,
    handleStartQuiz,
    showToast,
    t,
  ]);

  const handleOpenTonesTrainer = useCallback(() => {
    setSessionQueue(null);
    setQuizWords(null);
    setShowTonesTrainer(true);
    setActiveTab('today');
  }, []);

  const handleApplyQuizResults = useCallback(
    (
      outcomes: Array<{
        wordId: string;
        hadMistake: boolean;
        attempts: number;
        usedHint: boolean;
      }>
    ): BatchScheduleEntry[] => {
      const now = new Date();
      const today = getLocalDateString(now);
      const yesterday = getYesterdayDateString(now);
      const { nextProgressMap, entries, newCount, reviewCount } = scheduleBatchResults(
        progressMap,
        outcomes,
        now
      );

      setProgressMap(nextProgressMap);
      setDailyStats((prev) => {
        const base =
          prev.date === today
            ? prev
            : {
                date: today,
                newWordsToday: 0,
                reviewsToday: 0,
                streak: prev.lastStudyDate === yesterday ? prev.streak : 0,
                lastStudyDate: prev.lastStudyDate,
              };

        const nextStreak =
          base.lastStudyDate === today
            ? Math.max(1, base.streak)
            : base.lastStudyDate === yesterday
              ? base.streak + 1
              : 1;

        return {
          date: today,
          newWordsToday: base.newWordsToday + newCount,
          reviewsToday: base.reviewsToday + reviewCount,
          streak: nextStreak,
          lastStudyDate: today,
        };
      });

      return entries;
    },
    [progressMap]
  );

  const handleRateCard = useCallback(
    (wordId: string, grade: Grade, isNew: boolean, original: WordProgress|null, correction:boolean) => {
      const now = new Date();
      const today = getLocalDateString(now);
      const yesterday = getYesterdayDateString(now);

      setProgressMap((prev) => {
        const currentCard = original?.card ?? getOrCreateCard({},wordId);
        const scheduled = applyGrade(currentCard, grade, now);
        return {
          ...prev,
          [wordId]: {
            wordId,
            card: scheduled.card,
            lastRatedAt: now.toISOString(),
          },
        };
      });
      if(correction)return;

      setDailyStats((prev) => {
        const base =
          prev.date === today
            ? prev
            : {
                date: today,
                newWordsToday: 0,
                reviewsToday: 0,
                streak: prev.lastStudyDate === yesterday ? prev.streak : 0,
                lastStudyDate: prev.lastStudyDate,
              };

        const nextStreak =
          base.lastStudyDate === today
            ? Math.max(1, base.streak)
            : base.lastStudyDate === yesterday
              ? base.streak + 1
              : 1;

        return {
          date: today,
          newWordsToday: base.newWordsToday + (isNew ? 1 : 0),
          reviewsToday: base.reviewsToday + (isNew ? 0 : 1),
          streak: nextStreak,
          lastStudyDate: today,
        };
      });
    },
    []
  );

  const handleAddCustomWord = useCallback(
    (input: { simplified: string; pinyin: string; meaning: string; exampleZh?: string }) => {
      const meaningList = input.meaning
        .split(/[,;]/)
        .map((s) => s.trim())
        .filter(Boolean);

      const newWord: VocabWord = {
        id: `custom-${Date.now()}-${input.simplified}`,
        simplified: input.simplified,
        pinyin: input.pinyin,
        numericPinyin: input.pinyin,
        plainPinyin: stripPinyinTones(input.pinyin),
        radical: 'Custom',
        meanings: meaningList,
        meaningsRu: meaningList,
        level: 0,
        isCustom: true,
        example: input.exampleZh
          ? {
              zh: input.exampleZh,
              pinyin: input.pinyin,
              en: input.meaning,
              ru: input.meaning,
            }
          : undefined,
      };
      setCustomWords((prev) => [newWord, ...prev]);
      showToast(t.toasts.addedWord(newWord.simplified), 'success');
    },
    [showToast, t]
  );

  const handleDeleteCustomWord = useCallback(
    (wordId: string) => {
      setCustomWords((prev) => prev.filter((w) => w.id !== wordId));
      setProgressMap((prev) => {
        const next = { ...prev };
        delete next[wordId];
        return next;
      });
      showToast(t.toasts.removedWord, 'info');
    },
    [showToast, t]
  );

  const handleExportBackup = useCallback(() => {
    const payload = createBackupPayload(settings, dailyStats, progressMap, customWords);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `shigeci-backup-${getLocalDateString()}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    showToast(t.toasts.exportedBackup, 'success');
  }, [settings, dailyStats, progressMap, customWords, showToast, t]);

  const handleImportBackup = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const restored = parseBackupPayload(text);
        setSettings(restored.settings);
        setDailyStats(restored.dailyStats);
        setProgressMap(restored.progress);
        setCustomWords(restored.customWords);
        showToast(t.toasts.restoredBackup, 'success');
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : t.toasts.importFailed,
          'warning'
        );
      }
    },
    [showToast, t]
  );

  const handleResetAllProgress = useCallback(() => {
    setProgressMap({});
    setDailyStats({ ...DEFAULT_DAILY_STATS, date: getLocalDateString() });
    setCustomWords([]);
    setSessionQueue(null);
    showToast(t.toasts.progressReset, 'info');
  }, [showToast, t]);

  const handlePracticeWriting = useCallback((simplified: string) => {
    setWritingSeedWord(simplified);
    setSessionQueue(null);
    setActiveTab('writing');
  }, []);

  const home = activeTab === 'today' && !sessionQueue && !quizWords && !showTonesTrainer;
  const ru = settings.language === 'ru';
  const returnHome = () => {
    setActiveTab('today');
    setSessionQueue(null);
    setQuizWords(null);
    setShowTonesTrainer(false);
    window.scrollTo(0, 0);
  };
  return (
    <div className={home ? 'world-home' : 'learning-space relative min-h-dvh pb-12'}>
      <World key={account?.user?.id||'guest'} owner={account?.user?.id||'guest'} progress={progressMap} onMission={handleApplyQuizResults} hidden={!home} busy={!!activeGame || showCardLab || (showAccount && !!account)}
        login={account?.user?.login} settings={{...settings,activeHskLevels:effectiveLevels}} daily={dailyStats} due={dueCount} words={visibleWords}
        learned={totalLearnedCount} mastered={masteredCount} count={visibleWords.length} error={levelLoadError}
        onTravel={i => {
          if (i === 0) void handleStartSession(!dueCount && dailyStats.newWordsToday >= settings.dailyNewLimit);
          if (i === 1) handlePracticeWriting(writingSeedWord);
          if (i === 2) handleOpenTonesTrainer();
          if (i === 3) setActiveTab('topics');
        }}
        guest={!account?.user} onLevel={handleToggleLevel} onRefresh={() => fetchLevels(effectiveLevels, true)}
        onLab={() => setShowCardLab(true)} onQuickTest={handleStartQuickQuiz} onGame={setActiveGame}
        onDictionary={() => setActiveTab('vocabulary')} onSettings={() => setActiveTab('settings')}
        onAccount={() => setShowAccount(true)} speak={handleSpeak}/>
      {!home && <header className="study-top">
        <div>
          <button onClick={returnHome}><ArrowLeft/>{ru?'К миру':'World'}</button>
          <Mark/>
          <PWAInstallButton compact t={t.pwa} closeLabel={t.common.close}/>
          <button aria-label={t.settings.languageTitle} onClick={() => handleUpdateSettings({language: ru?'en':'ru'})}>{settings.language.toUpperCase()}</button>
          <button aria-label={t.common.toggleTheme} onClick={() => handleUpdateSettings({theme:settings.theme === 'dark'?'light':'dark'})}>{settings.theme === 'dark'?<Sun/>:<Moon/>}</button>
          <button aria-label={ru?'Личный кабинет':'Account'} onClick={() => setShowAccount(true)}><UserRound/></button>
          <button aria-label={t.nav.settings} onClick={() => {returnHome();setActiveTab('settings');}}><Settings/></button>
        </div>
      </header>}
      {!home && <main className="mx-auto max-w-6xl px-4 sm:px-6 pt-5 sm:pt-8">
        <React.Suspense fallback={<div className="world-loading" role="status">十个词</div>}>
        <ErrorBoundary
          t={t.errorBoundary}
          onResetView={() => {
            setSessionQueue(null);
            setQuizWords(null);
            setShowTonesTrainer(false);
            setActiveTab('today');
          }}
        >
          {activeTab === 'today' &&
            (showTonesTrainer ? (
              <TonesTrainerView
                t={t}
                speechRate={settings.defaultSpeechRate}
                onSpeak={handleSpeak}
                onClose={() => setShowTonesTrainer(false)}
              />
            ) : quizWords ? (
              <QuizSession
                words={quizWords}
                distractorPool={
                  quizWords.every((w) => w.id.startsWith('radical-'))
                    ? RADICAL_BRICK_WORDS
                    : [...customWords, ...visibleWords]
                }
                progressMap={progressMap}
                settings={settings}
                t={t}
                onToggleToneColors={() =>
                  handleUpdateSettings({ toneColorsEnabled: !settings.toneColorsEnabled })
                }
                onTogglePinyin={() =>
                  handleUpdateSettings({ showPinyin: !settings.showPinyin })
                }
                onSpeak={handleSpeak}
                onApplyQuizResults={handleApplyQuizResults}
                onExit={() => setQuizWords(null)}
              />
            ) : sessionQueue ? (
              <StudySession
                key={sessionKey}
                sessionKey={sessionKey}
                queue={sessionQueue}
                vocabWords={[...customWords, ...visibleWords]}
                progressMap={progressMap}
                settings={settings}
                t={t}
                onToggleToneColors={() =>
                  handleUpdateSettings({ toneColorsEnabled: !settings.toneColorsEnabled })
                }
                onTogglePinyin={() =>
                  handleUpdateSettings({ showPinyin: !settings.showPinyin })
                }
                onSpeak={handleSpeak}
                onSpeakEnglish={handleSpeakEnglish}
                onRateCard={handleRateCard}
                onStartQuiz={handleStartQuiz}
                onExitSession={() => setSessionQueue(null)}
              />
            ) : null)}

          {activeTab === 'topics' && (
            <TopicsView
              words={visibleWords}
              customWords={customWords}
              progressMap={progressMap}
              settings={settings}
              t={t}
              onChangePackSize={(size) => handleUpdateSettings({ dailyNewLimit: size })}
              onStartTopicPack={handleStartTopicPack}
              onTestTopicPack={handleStartQuiz}
              onOpenTonesTrainer={handleOpenTonesTrainer}
              onSpeakChinese={handleSpeak}
              onSpeakEnglish={handleSpeakEnglish}
            />
          )}

          {activeTab === 'vocabulary' && (
            <VocabularyView
              words={visibleWords}
              customWords={customWords}
              progressMap={progressMap}
              settings={settings}
              t={t}
              onSpeak={handleSpeak}
              onSpeakEnglish={handleSpeakEnglish}
              onAddCustomWord={handleAddCustomWord}
              onDeleteCustomWord={handleDeleteCustomWord}
              onPracticeWriting={handlePracticeWriting}
            />
          )}

          {activeTab === 'writing' && (
            <WritingStudioView
              initialWord={writingSeedWord}
              words={visibleWords}
              settings={settings}
              t={t}
              onSpeak={handleSpeak}
              onSpeakEnglish={handleSpeakEnglish}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              settings={settings}
              t={t}
              onUpdateSettings={handleUpdateSettings}
              onSpeak={handleSpeak}
              onSpeakEnglish={handleSpeakEnglish}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetAllProgress={handleResetAllProgress}
            />
          )}
        </ErrorBoundary>
        </React.Suspense>
      </main>}

      {!isOnline && (
        <div className="fixed bottom-20 md:bottom-5 left-4 z-40 glass-surface flex items-center gap-2 rounded-2xl px-3.5 py-2 text-xs font-medium text-amber-800 dark:text-amber-300">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span>{t.common.offlineBanner}</span>
        </div>
      )}

      {saveFailed && <div role="alert" className="fixed top-2 inset-x-2 z-[90] mx-auto max-w-lg rounded-xl bg-amber-100 p-3 text-amber-950">
        {settings.language === 'ru' ? 'Прогресс не сохранён на устройстве. Скачайте копию до закрытия вкладки.' : 'Progress could not be saved. Download a backup before closing this tab.'}
        <button className="ml-2 underline" onClick={handleExportBackup}>{settings.language === 'ru' ? 'Скачать копию' : 'Download backup'}</button>
      </div>}
      {syncStatus&&<div role="alert" className="fixed bottom-1 inset-x-2 z-[95] mx-auto max-w-lg rounded-xl bg-amber-100 p-3 text-sm text-amber-950">
        {syncStatus==='conflict'?<>Есть другая версия прогресса. При объединении сохранятся последние оценки и оба набора слов.
          <button className="mx-2 underline" onClick={async()=>{try{const data=await sync.current?.merge();if(data)applyLearning(data);}catch{showToast('Нет связи с сервером','warning');}}}>Объединить</button></>
          :<>{syncStatus} <button className="underline" onClick={()=>void sync.current?.retry()}>Повторить</button></>}
        <button className="ml-2 underline" onClick={handleExportBackup}>Скачать копию</button>
      </div>}
      {accountError && (showAccount || account?.user) && <div role="alert" className="fixed top-2 inset-x-2 z-[89] mx-auto max-w-lg rounded-xl bg-amber-100 p-3 text-sm text-amber-950">
        Сервер аккаунтов недоступен: {accountError}. <button className="underline" onClick={() => void refreshAccount()}>Повторить</button>
      </div>}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-5 right-4 left-4 md:left-auto md:max-w-sm z-50 glass-surface flex items-start justify-between gap-3 rounded-2xl p-4 text-xs font-medium text-slate-800 dark:text-slate-100"
        >
          <span className="leading-relaxed">{toast.text}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/50 dark:hover:bg-slate-800/60"
            aria-label={t.common.close}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {showCardLab && (
        <ErrorBoundary
          t={t.errorBoundary}
          onResetView={() => setShowCardLab(false)}
        >
          <React.Suspense
            fallback={
              <div className="fixed inset-0 z-50 flex h-[100dvh] items-center justify-center bg-[#f3f7f9] text-sm font-semibold text-slate-600 dark:bg-[#090d16] dark:text-slate-300">
                {t.cardLab.title}...
              </div>
            }
          >
            <CardLabView
              isDark={settings.theme === 'dark'}
              language={settings.language}
              initialShowPinyin={settings.showPinyin}
              initialToneColors={settings.toneColorsEnabled}
              vocabWords={[...customWords, ...visibleWords]}
              t={t}
              onSpeak={handleSpeak}
              onSpeakEnglish={handleSpeakEnglish}
              onClose={() => setShowCardLab(false)}
            />
          </React.Suspense>
        </ErrorBoundary>
      )}
      {activeGame && (
        <ErrorBoundary
          t={t.errorBoundary}
          onResetView={() => setActiveGame(null)}
        >
          <React.Suspense fallback={<div className="world-loading" role="status">夜市</div>}>
          <ActiveGameHost
            activeGame={activeGame}
            vocabWords={[...customWords, ...visibleWords]}
            language={settings.language}
            isDark={true}
            toneColorsEnabled={settings.toneColorsEnabled}
            canvasT={t.canvas}
            onSpeak={handleSpeak}
            onClose={() => setActiveGame(null)}
          />
          </React.Suspense>
        </ErrorBoundary>
      )}
      {showAccount && account && <AccountPanel state={account} onRefresh={refreshAccount} onClose={() => setShowAccount(false)} onOpenBonus={() => {
        setShowAccount(false);
        const travelWords = levelWords.filter((word) => classifyWordTopic(word) === 'travel').slice(0, 20);
        if (travelWords.length) void handleStartTopicPack(travelWords);
        else showToast('В выбранных уровнях пока нет слов для подборки «Путешествие»', 'info');
      }} />}
    </div>
  );
}
