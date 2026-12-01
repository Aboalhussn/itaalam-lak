import { useEffect, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useApp } from './lib/store';
import { scheduleWebReminder } from './lib/notify';
import { setPreferredVoice } from './lib/speech';
import Main from './screens/Main';
import Placement from './screens/Placement';
import PlacementResult from './screens/PlacementResult';
import Join from './screens/Join';
import Home from './screens/Home';
import Lesson from './screens/lesson/Lesson';
import Done from './screens/Done';
import Stories from './screens/stories/Stories';
import StoryReader from './screens/stories/StoryReader';
import StoryQuiz from './screens/stories/StoryQuiz';
import Notebook from './screens/notebook/Notebook';
import Writing from './screens/Writing';
import ReviewSession from './screens/ReviewSession';
import Profile from './screens/Profile';
import Path from './screens/Path';
import Checkpoint from './screens/Checkpoint';
import EditProfile from './screens/EditProfile';
import Settings from './screens/Settings';
import WeeklyTest from './screens/WeeklyTest';
import Leaderboard from './screens/Leaderboard';
import { syncNow } from './lib/sync';
import { applyFavicon } from './lib/favicon';
import { AccountProvider } from './lib/account';
import Auth, { ResetPassword } from './screens/Auth';
import { recordAppOpen } from '@itaalam/core';

function RequireOnboarded({ children }: { children: ReactNode }) {
  const { state } = useApp();
  return state.profile.onboarded ? <>{children}</> : <Navigate to="/" replace />;
}

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/** Push queued leaderboard XP on launch, when back online and after each lesson. */
function Sync() {
  const { state, update } = useApp();
  // Count today's visit for the friends' streak board (also when the tab comes back after midnight).
  useEffect(() => {
    const open = () => document.visibilityState === 'visible' && update((s) => recordAppOpen(s, Date.now()));
    open();
    document.addEventListener('visibilitychange', open);
    return () => document.removeEventListener('visibilitychange', open);
  }, [update, state.profile.onboarded]);
  useEffect(() => {
    void syncNow(state, update);
    const on = () => void syncNow(state, update);
    window.addEventListener('online', on);
    return () => window.removeEventListener('online', on);
  }, [state.progress.xp, state.profile.groupCode, state.progress.openStreak.lastDay]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

function Reminders() {
  const { state } = useApp();
  // Favicon by days away: set at startup and whenever lessons or the setting change.
  useEffect(() => {
    applyFavicon(state);
  }, [state.settings.dynamicIcon, state.progress.lessonDays.length, state.progress.streak.lastDay]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setPreferredVoice(state.settings.voiceId);
  }, [state.settings.voiceId]);
  useEffect(() => {
    scheduleWebReminder(state);
  }, [state.profile.reminderOn, state.profile.reminderTime, state.session?.done]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

export default function App() {
  const { state } = useApp();
  const guard = (el: ReactNode) => <RequireOnboarded>{el}</RequireOnboarded>;
  return (
    <HashRouter>
      <AccountProvider>
      <ScrollTop />
      <Reminders />
      <Sync />
      <div className="app">
        <Routes>
          <Route path="/" element={state.profile.onboarded ? <Navigate to="/path" replace /> : <Main />} />
          <Route path="/placement" element={<Placement />} />
          <Route path="/placement/result" element={<PlacementResult />} />
          <Route path="/join" element={<Join />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/home" element={guard(<Home />)} />
          <Route path="/lesson" element={guard(<Lesson />)} />
          <Route path="/done" element={guard(<Done />)} />
          <Route path="/stories" element={guard(<Stories />)} />
          <Route path="/stories/:id" element={guard(<StoryReader />)} />
          <Route path="/stories/:id/quiz" element={guard(<StoryQuiz />)} />
          <Route path="/notebook" element={guard(<Notebook />)} />
          <Route path="/review" element={guard(<ReviewSession />)} />
          <Route path="/writing" element={guard(<Writing />)} />
          <Route path="/leaderboard" element={guard(<Leaderboard />)} />
          <Route path="/path" element={guard(<Path />)} />
          <Route path="/checkpoint/:level" element={guard(<Checkpoint />)} />
          <Route path="/profile" element={guard(<Profile />)} />
          <Route path="/profile/edit" element={guard(<EditProfile />)} />
          <Route path="/settings" element={guard(<Settings />)} />
          <Route path="/weekly" element={guard(<WeeklyTest />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      </AccountProvider>
    </HashRouter>
  );
}
