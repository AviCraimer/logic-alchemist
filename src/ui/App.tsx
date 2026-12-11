import { useEffect } from 'react';
import { openLevelToResume, useStore } from '../state/store';
import { LevelSelect, Play } from './Play';
import { ReadingTip } from './ReadingTip';
import { CourierDialog, CourierToastView, useScrollArrival } from './Courier';

export function App() {
  const screen = useStore((s) => s.screen);
  const hasSession = useStore((s) => s.session !== null);
  // after a reload (e.g. an accidental pull-to-refresh), reopen the level that was open in this tab
  useEffect(() => {
    const id = openLevelToResume();
    if (id && !useStore.getState().session) useStore.getState().openLevel(id);
  }, []);
  // a Courier scroll in the link (#scroll=…): read once, the fragment stripped
  useScrollArrival();
  return (
    <>
      {screen === 'play' && hasSession ? <Play /> : <LevelSelect />}
      <ReadingTip />
      <CourierDialog />
      <CourierToastView />
    </>
  );
}
