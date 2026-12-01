import { useEffect, type ReactNode } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import ar from '@itaalam/i18n';
import { useApp } from './lib/store';
import { scheduleWebReminder } from './lib/notify';
import Main from './screens/Main';
import Placement from './screens/Placement';
import PlacementResult from './screens/PlacementResult';
import Join from './screens/Join';
import Home from './screens/Home';
import Lesson from './screens/lesson/Lesson';
import Done from './screens/Done';
import Soon from './screens/Soon';
import Stories from './screens/stories/Stories';
import StoryReader from './screens/stories/StoryReader';
import StoryQuiz from './screens/stories/StoryQuiz';
import Notebook from './screens/notebook/Notebook';
import Writing from './screens/Writing';
import ReviewSession from './screens/ReviewSession';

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

function Reminders() {
  const { state } = useApp();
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
      <ScrollTop />
      <Reminders />
      <div className="app">
        <Routes>
          <Route path="/" element={state.profile.onboarded ? <Navigate to="/home" replace /> : <Main />} />
          <Route path="/placement" element={<Placement />} />
          <Route path="/placement/result" element={<PlacementResult />} />
          <Route path="/join" element={<Join />} />
          <Route path="/home" element={guard(<Home />)} />
          <Route path="/lesson" element={guard(<Lesson />)} />
          <Route path="/done" element={guard(<Done />)} />
          <Route path="/stories" element={guard(<Stories />)} />
          <Route path="/stories/:id" element={guard(<StoryReader />)} />
          <Route path="/stories/:id/quiz" element={guard(<StoryQuiz />)} />
          <Route path="/notebook" element={guard(<Notebook />)} />
          <Route path="/review" element={guard(<ReviewSession />)} />
          <Route path="/writing" element={guard(<Writing />)} />
          <Route path="/leaderboard" element={guard(<Soon title={ar.leaderboard} />)} />
          <Route path="/profile" element={guard(<Soon title={ar.profile} />)} />
          <Route path="/settings" element={guard(<Soon title={ar.settings} />)} />
          <Route path="/weekly" element={guard(<Soon title={ar.weeklyTest} />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
    </HashRouter>
  );
}
