import { useEffect } from 'react';
import { openLevelToResume, useStore } from '../state/store';
import { LevelSelect, Play } from './Play';
import { ReadingTip } from './ReadingTip';

export function App() {
  const screen = useStore((s) => s.screen);
  const hasSession = useStore((s) => s.session !== null);
  // after a reload (e.g. an accidental pull-to-refresh), reopen the level that was open in this tab
  useEffect(() => {
    const id = openLevelToResume();
    if (id && !useStore.getState().session) useStore.getState().openLevel(id);
  }, []);
  return (
    <>
      {screen === 'play' && hasSession ? <Play /> : <LevelSelect />}
      <ReadingTip />
    </>
  );
}
