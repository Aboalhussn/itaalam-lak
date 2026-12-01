import { describe, expect, it } from 'vitest';
import {
  addDays,
  answerPlacement,
  answerQuiz,
  awardBadges,
  buildDailyLesson,
  buildWeeklyTest,
  checkDictation,
  checkOrdering,
  compareSpeech,
  completeDay,
  createInitialState,
  dayKey,
  dayStartMs,
  daysLeftInWeek,
  dueCards,
  ensureSession,
  exportBackup,
  finishLesson,
  gradeCard,
  importBackup,
  intervalLabel,
  learnWord,
  levelFromXp,
  liveStreak,
  makeCloze,
  makeRng,
  meaningQuestion,
  newCard,
  nextInterval,
  nextPlacementItem,
  orderingExercise,
  placementResult,
  review,
  startPlacement,
  strength,
  weekId,
  weekdayIndex,
  normalizeGroupCode,
  addCustomWord,
  MemoryStorage,
  saveState,
  loadState,
  advance,
  stepSize,
  nextTimeOfDay,
} from '../src';
import { catalog } from './fixture';

const NOW = Date.UTC(2026, 11, 1, 5, 0); // 2026-12-01 08:00 Baghdad (Tuesday)
const DAY = 86400000;

describe('Asia/Baghdad dates', () => {
  it('uses UTC+3 for day keys', () => {
    expect(dayKey(Date.UTC(2026, 11, 1, 20, 59))).toBe('2026-12-01');
    expect(dayKey(Date.UTC(2026, 11, 1, 21, 0))).toBe('2026-12-02');
  });
  it('weeks start on Saturday', () => {
    expect(weekdayIndex('2026-11-28')).toBe(0); // Saturday
    expect(weekdayIndex('2026-12-04')).toBe(6); // Friday
    expect(weekId('2026-12-01')).toBe('2026-11-28');
    expect(daysLeftInWeek('2026-12-01')).toBe(4);
  });
  it('adds days across month ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('finds the next reminder time', () => {
    const at = nextTimeOfDay('07:00', NOW); // 08:00 now → tomorrow 07:00
    expect(dayKey(at)).toBe('2026-12-02');
    expect(at - dayStartMs('2026-12-02')).toBe(7 * 3600000);
  });
});

describe('SM-2 SRS', () => {
  const card = newCard('word', 'a2-001', 'lesson', NOW, { dueTomorrow: false });
  it('first intervals match the design labels', () => {
    expect(intervalLabel(nextInterval(card, 'again'))).toBe('بعد دقيقة');
    expect(intervalLabel(nextInterval(card, 'hard'))).toBe('بعد 10 د');
    expect(intervalLabel(nextInterval(card, 'good'))).toBe('باچر');
    expect(intervalLabel(nextInterval(card, 'easy'))).toBe('بعد 4 أيام');
  });
  it('grows intervals by ease and resets on again', () => {
    const c1 = review(card, 'good', NOW);
    expect(c1.intervalMin).toBe(1440);
    const c2 = review(c1, 'good', NOW + DAY);
    expect(c2.intervalMin).toBe(3600); // ×2.5
    const c3 = review(c2, 'easy', NOW + 4 * DAY);
    expect(c3.intervalMin).toBe(Math.round(3600 * 2.5 * 1.4));
    const c4 = review(c3, 'again', NOW + 20 * DAY);
    expect(c4.intervalMin).toBe(1);
    expect(c4.reps).toBe(0);
    expect(c4.lapses).toBe(1);
    expect(c4.ease).toBeLessThan(c3.ease);
  });
  it('new lesson words are due tomorrow', () => {
    const c = newCard('word', 'x', 'lesson', NOW);
    expect(dueCards({ [c.id]: c }, NOW)).toHaveLength(0);
    expect(dueCards({ [c.id]: c }, NOW + DAY)).toHaveLength(1);
  });
  it('strength dots follow the interval', () => {
    expect(strength({ intervalMin: 0, reps: 0 })).toBe(1);
    expect(strength({ intervalMin: 1440 * 8, reps: 3 })).toBe(3);
    expect(strength({ intervalMin: 1440 * 90, reps: 6 })).toBe(5);
  });
});

describe('generators and scoring', () => {
  const rng = makeRng('t');
  it('meaning question has 4 unique options with the answer', () => {
    const q = meaningQuestion(catalog.words[10]!, catalog.words, rng);
    expect(q.options).toHaveLength(4);
    expect(new Set(q.options).size).toBe(4);
    expect(q.options[q.answer]).toBe('آخر موعد للتسليم');
  });
  it('makes cloze sentences', () => {
    expect(makeCloze('Can I borrow your charger?', 'borrow')).toBe('Can I ___ your charger?');
    expect(makeCloze('No match here', 'borrow')).toBeNull();
  });
  it('ordering exercise strips punctuation and adds 2 distractors', () => {
    const ex = orderingExercise(catalog.sentences[0]!, catalog.sentences, rng);
    expect(ex.answer).toEqual(['Could', 'you', 'send', 'me', 'the', 'file', 'please']);
    expect(ex.chips).toHaveLength(9);
    expect(checkOrdering(ex.answer, ['could', 'you', 'send', 'me', 'the', 'file', 'please'])).toBe(true);
    expect(checkOrdering(ex.answer, ['you', 'could'])).toBe(false);
  });
  it('scores pronunciation per word', () => {
    const r = compareSpeech("I'd like a cup of tea, please.", 'I would like a cup of tee please');
    expect(r.words.map((w) => w.mark)).toEqual(['ok', 'ok', 'ok', 'ok', 'ok', 'warn', 'ok']);
    expect(r.score).toBeGreaterThanOrEqual(85);
    expect(r.firstWarn).toBe('tea');
    expect(compareSpeech('Hello there', '').score).toBe(0);
  });
  it('accepts dictation ignoring case and punctuation', () => {
    expect(checkDictation('Could you send me the file, please?', 'could you send me the file please')).toBe(true);
    expect(checkDictation('Could you send me the file, please?', 'send me file')).toBe(false);
  });
});

describe('placement', () => {
  it('is adaptive and stops after 15', () => {
    let st = startPlacement();
    const rng = makeRng(1);
    let item = nextPlacementItem(catalog.placement, st, rng);
    expect(item?.level).toBe('A2');
    let n = 0;
    while (item) {
      st = answerPlacement(st, item, item.level !== 'B1'); // knows A1/A2 but not B1
      item = nextPlacementItem(catalog.placement, st, rng);
      n++;
    }
    expect(n).toBe(15);
    expect(placementResult(st).level).toBe('A2');
  });
});

describe('daily lesson', () => {
  const base = { ...createInitialState(NOW, 'dev-1'), profile: { ...createInitialState(NOW, 'dev-1').profile, level: 'A1' as const } };
  it('builds the steps without review on day one', () => {
    const plan = buildDailyLesson(base, catalog, '2026-12-01', NOW);
    expect(plan.steps.map((s) => s.kind)).toEqual(['new', 'listening', 'speak', 'grammar', 'quiz']);
    const quiz = plan.steps.find((s) => s.kind === 'quiz');
    expect(quiz && stepSize(quiz)).toBe(5);
  });
  it('is deterministic for a day', () => {
    expect(buildDailyLesson(base, catalog, '2026-12-01', NOW)).toEqual(buildDailyLesson(base, catalog, '2026-12-01', NOW));
  });
  it('runs a full lesson: learn, quiz, finish, streak', () => {
    let s = ensureSession(base, catalog, NOW);
    const newStep = s.session!.plan.steps[0]!;
    expect(newStep.kind).toBe('new');
    if (newStep.kind === 'new') for (const id of newStep.wordIds) s = learnWord(s, id, NOW);
    expect(s.progress.learnedWordIds.length).toBeGreaterThan(0);
    const quiz = s.session!.plan.steps.find((x) => x.kind === 'quiz');
    if (quiz?.kind === 'quiz') {
      const q = quiz.questions[0]!;
      s = answerQuiz(s, q, (q.answer + 1) % q.options.length, NOW);
      expect(s.session!.wrong).toHaveLength(1);
    }
    s = advance(s);
    const done = finishLesson(s, catalog, NOW);
    expect(done.state.session!.done).toBe(true);
    expect(done.state.progress.streak.current).toBe(1);
    expect(done.state.progress.xp).toBeGreaterThan(20);
    // tomorrow's lesson includes a review step
    const tomorrow = ensureSession(done.state, catalog, NOW + DAY);
    expect(tomorrow.session!.plan.steps[0]!.kind).toBe('review');
    const reviewStep = tomorrow.session!.plan.steps[0]!;
    if (reviewStep.kind === 'review') {
      const after = gradeCard(tomorrow, reviewStep.cardIds[0]!, 'good', NOW + DAY);
      expect(after.cards[reviewStep.cardIds[0]!]!.reps).toBe(1);
    }
  });
});

describe('streak, xp, badges', () => {
  it('counts consecutive days and uses one freeze per week', () => {
    let st = { current: 0, best: 0, lastDay: null as string | null, freezeWeek: null as string | null };
    st = completeDay(st, '2026-11-28');
    st = completeDay(st, '2026-11-29');
    expect(st.current).toBe(2);
    st = completeDay(st, '2026-12-01'); // missed 30th → freeze
    expect(st.current).toBe(3);
    expect(st.freezeWeek).toBe('2026-11-28');
    expect(liveStreak(st, '2026-12-03')).toBe(0); // missed 2nd, freeze already used this week
    st = completeDay(st, '2026-12-03');
    expect(st.current).toBe(1);
    expect(st.best).toBe(3);
  });
  it('levels every 100 XP', () => {
    expect(levelFromXp(0)).toBe(1);
    expect(levelFromXp(340)).toBe(4);
  });
  it('awards the 7-day badge once', () => {
    const s = createInitialState(NOW, 'd');
    s.progress.streak.best = 7;
    const r = awardBadges(s, NOW);
    expect(r.earned).toEqual(['streak7']);
    expect(awardBadges(r.state, NOW).earned).toEqual([]);
  });
});

describe('notebook, storage, backup, weekly', () => {
  it('adds custom words once', () => {
    const s = createInitialState(NOW, 'd');
    const r = addCustomWord(s, { en: 'commute', ar: 'التنقل اليومي للشغل', topic: 'work' }, NOW);
    expect(Object.keys(r.state.cards)).toHaveLength(1);
    expect(addCustomWord(r.state, { en: 'Commute', ar: 'x', topic: 'work' }, NOW).error).toBe('exists');
    expect(addCustomWord(s, { en: ' ', ar: '', topic: 'work' }, NOW).error).toBe('empty');
  });
  it('validates group codes', () => {
    expect(normalizeGroupCode('itl-4821')).toBe('ITL-4821');
    expect(normalizeGroupCode('4821')).toBe('ITL-4821');
    expect(normalizeGroupCode('abc')).toBeNull();
  });
  it('round-trips state and backups', async () => {
    const st = new MemoryStorage();
    const s = createInitialState(NOW, 'dev-x');
    await saveState(st, s);
    expect((await loadState(st, NOW))?.profile.deviceId).toBe('dev-x');
    expect(importBackup(exportBackup(s, NOW), NOW).profile.deviceId).toBe('dev-x');
    expect(() => importBackup('{"app":"other"}', NOW)).toThrow();
  });
  it('builds a 20-question weekly test', () => {
    const s = createInitialState(NOW, 'd');
    const qs = buildWeeklyTest(s, catalog, NOW);
    expect(qs.length).toBeGreaterThan(10);
    expect(qs.length).toBeLessThanOrEqual(20);
  });
});

import { RateLimiter, applyFix, arabicHint, checkWriting, filterNotebook, finishStory, lookupWord, notebookEntries, parseMatches, setStoryProgress, usesWord } from '../src';

describe('phase 3 logic', () => {
  it('rate limits at 20 per minute', () => {
    const l = new RateLimiter();
    for (let i = 0; i < 20; i++) expect(l.tryTake(1000 + i)).toBe(true);
    expect(l.tryTake(2000)).toBe(false);
    expect(l.tryTake(61_100)).toBe(true);
  });
  it('turns LanguageTool matches into Arabic hints and fixes', () => {
    const text = 'I usually wakes up at 7.';
    const issues = parseMatches(text, [
      { message: 'agreement', offset: 10, length: 5, replacements: [{ value: 'wake' }], rule: { id: 'PERS_PRONOUN_AGREEMENT', category: { id: 'GRAMMAR' } } },
    ]);
    expect(issues[0]!.original).toBe('wakes');
    expect(issues[0]!.hintAr).toContain('ما نضيف s');
    expect(applyFix(text, issues[0]!)).toBe('I usually wake up at 7.');
    expect(arabicHint('X', 'TYPOS', 'teh', 'the')).toContain('إملائي');
    expect(usesWord(text, 'usually')).toBe(true);
  });
  it('reports offline when fetch fails', async () => {
    await expect(checkWriting('Hi', { fetchImpl: (() => Promise.reject(new Error('x'))) as unknown as typeof fetch })).rejects.toThrow('network');
  });
  it('tracks story progress and finish XP once', () => {
    let s = createInitialState(NOW, 'd');
    s = setStoryProgress(s, 'st-01', 0.4);
    s = setStoryProgress(s, 'st-01', 0.2);
    expect(s.progress.stories['st-01']!.progress).toBe(0.4);
    s = finishStory(s, 'st-01', 3, NOW);
    expect(s.progress.xp).toBe(15 + 15);
    expect(finishStory(s, 'st-01', 4, NOW).progress.xp).toBe(30);
  });
  it('looks up inflected words and lists the notebook', () => {
    const story = { id: 'st-x', level: 'A1' as const, order: 1, title: 't', minutes: 2, paragraphs: ['She drinks water.'], glossary: [], questions: [] };
    expect(lookupWord('drinks', story, catalog)?.ar).toBe('يشرب');
    expect(lookupWord('zzz', story, catalog)).toBeNull();
    let s = createInitialState(NOW, 'd');
    s = learnWord(s, 'a1-001', NOW);
    s = addCustomWord(s, { en: 'commute', ar: 'التنقل', topic: 'work' }, NOW + 1).state;
    const all = notebookEntries(s, catalog);
    expect(all.map((e) => e.en)).toEqual(['commute', 'apple']);
    expect(filterNotebook(all, 'mine', '')).toHaveLength(1);
    expect(filterNotebook(all, 'all', 'app')).toHaveLength(1);
  });
});

import { fetchWeekBoard, isConfigured, leaveGroup, pendingSync, pushScore, finishWeeklyTest, weeklyUnlocked } from '../src';

describe('phase 4 logic', () => {
  const cfg = { url: 'https://x.supabase.co', anonKey: 'k' };
  it('queues unsynced XP and marks it pushed', async () => {
    let s = createInitialState(NOW, '00000000-0000-4000-8000-000000000000');
    s.profile.groupCode = 'ITL-4821';
    s.profile.name = 'Ali';
    s = learnWord(s, 'a1-001', NOW);
    expect(pendingSync(s, NOW)).toEqual({ week: '2026-11-28', xp: 3, pending: 3 });
    const calls: { url: string; body: string }[] = [];
    const f = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: String(init.body) });
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;
    s = await pushScore(s, cfg, NOW, f);
    expect(calls[0]!.url).toContain('/rest/v1/rpc/upsert_score');
    expect(JSON.parse(calls[0]!.body).p_xp).toBe(3);
    expect(pendingSync(s, NOW)!.pending).toBe(0);
    expect(isConfigured({ url: '', anonKey: '' })).toBe(false);
    expect(leaveGroup(s).profile.groupCode).toBeNull();
  });
  it('ranks the weekly board and marks me', async () => {
    const s = createInitialState(NOW, 'me');
    s.profile.groupCode = 'ITL-4821';
    const f = (async () => new Response(JSON.stringify([{ device_id: 'a', name: 'زينب', xp: 415 }, { device_id: 'me', name: 'أنا', xp: 340 }]))) as unknown as typeof fetch;
    const rows = await fetchWeekBoard(s, cfg, NOW, f);
    expect(rows.map((r) => [r.rank, r.me])).toEqual([[1, false], [2, true]]);
  });
  it('unlocks the weekly test every 7 lessons and awards +50 XP', () => {
    let s = createInitialState(NOW, 'd');
    s.progress.lessonsCompleted = 7;
    expect(weeklyUnlocked(s)).toBe(true);
    s = finishWeeklyTest(s, 16, 20, NOW);
    expect(s.progress.xp).toBe(50);
    expect(s.progress.weekly.lastScore).toBe(80);
    expect(weeklyUnlocked(s)).toBe(false);
  });
});

import { fetchStreakBoard, recordAppOpen } from '../src';

describe('app-open streak board', () => {
  it('counts days the app is opened and pushes them once per day', async () => {
    let s = createInitialState(NOW, 'me');
    s.profile.onboarded = true;
    s.profile.groupCode = 'ITL-4821';
    s.profile.name = 'Ali';
    s = recordAppOpen(s, NOW - 86400000);
    s = recordAppOpen(s, NOW);
    s = recordAppOpen(s, NOW + 3600000);
    expect(s.progress.openStreak.current).toBe(2);
    const calls: string[] = [];
    const f = (async (url: string) => {
      calls.push(url);
      return new Response(null, { status: 204 });
    }) as unknown as typeof fetch;
    s = await pushScore(s, { url: 'https://x.supabase.co', anonKey: 'k' }, NOW, f);
    expect(calls.some((u) => u.endsWith('rpc/upsert_member'))).toBe(true);
    const n = calls.length;
    s = await pushScore(s, { url: 'https://x.supabase.co', anonKey: 'k' }, NOW, f);
    expect(calls.length).toBe(n);
  });
  it('ranks friends by live streak; lapsed streaks show 0', async () => {
    const s = createInitialState(NOW, 'me');
    s.profile.groupCode = 'ITL-4821';
    const f = (async () =>
      new Response(
        JSON.stringify([
          { device_id: 'a', name: 'زينب', streak: 20, best_streak: 20, last_day: '2026-11-25' },
          { device_id: 'me', name: 'أنا', streak: 5, best_streak: 9, last_day: '2026-12-01' },
          { device_id: 'b', name: 'علي', streak: 7, best_streak: 7, last_day: '2026-11-30' },
        ]),
      )) as unknown as typeof fetch;
    const rows = await fetchStreakBoard(s, { url: 'https://x.supabase.co', anonKey: 'k' }, NOW, f);
    expect(rows.map((r) => [r.name, r.xp, r.rank])).toEqual([['علي', 7, 1], ['أنا', 5, 2], ['زينب', 0, 3]]);
  });
});

import { AuthError, signIn, signUp, syncProgress, type Session } from '../src';

describe('accounts and cloud sync', () => {
  const cfg = { url: 'https://x.supabase.co', anonKey: 'k' };
  const token = { access_token: 'a', refresh_token: 'r', expires_in: 3600, user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@b.co', user_metadata: { name: 'Ali' } } };
  const sess: Session = { accessToken: 'a', refreshToken: 'r', expiresAt: NOW + 3_600_000, userId: token.user.id, email: 'a@b.co', name: 'Ali' };
  const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status });

  it('signs in and maps auth errors to Arabic-friendly codes', async () => {
    const s = await signIn(cfg, 'a@b.co', 'secret1', NOW, (async () => json(token)) as unknown as typeof fetch);
    expect(s.userId).toBe(token.user.id);
    await expect(signIn(cfg, 'a@b.co', 'bad', NOW, (async () => json({ error_code: 'invalid_credentials' }, 400)) as unknown as typeof fetch)).rejects.toMatchObject({ code: 'invalid' });
    await expect(signUp(cfg, 'nope', 'secret1', 'x', NOW)).rejects.toBeInstanceOf(AuthError);
    await expect(signUp(cfg, 'a@b.co', '123', 'x', NOW)).rejects.toMatchObject({ code: 'weak' });
    expect(await signUp(cfg, 'a@b.co', 'secret1', 'Ali', NOW, (async () => json({ id: 'u', identities: [{}] })) as unknown as typeof fetch)).toBeNull();
  });

  it('login pulls the account copy; signup uploads this device', async () => {
    const remoteState = createInitialState(NOW, 'old');
    remoteState.progress.xp = 500;
    const calls: string[] = [];
    const f = (async (url: string, init: RequestInit) => {
      calls.push(`${init.method} ${url}`);
      return init.method === 'GET' ? json([{ state: remoteState, updated_at: NOW - 1000 }]) : new Response(null, { status: 201 });
    }) as unknown as typeof fetch;
    const local = { ...createInitialState(NOW, 'dev'), updatedAt: NOW };
    const r = await syncProgress(cfg, sess, local, 'login', NOW, f);
    expect(r.pulled).toBe(true);
    expect(r.state.progress.xp).toBe(500);
    expect(r.state.profile.deviceId).toBe(sess.userId);
    const up = await syncProgress(cfg, sess, local, 'signup', NOW, f);
    expect(up.pulled).toBe(false);
    expect(calls.at(-1)).toContain('POST https://x.supabase.co/rest/v1/progress');
    // auto: local changed after last sync, remote older → upload
    const auto = await syncProgress(cfg, sess, { ...up.state, updatedAt: NOW + 5000 }, 'auto', NOW, f);
    expect(auto.pulled).toBe(false);
    expect(auto.state.cloud?.syncedAt).toBe(NOW + 5000);
  });
});
