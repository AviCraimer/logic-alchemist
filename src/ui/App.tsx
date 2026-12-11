import { useStore } from '../state/store';
import { LevelSelect, Play } from './Play';
import { ReadingTip } from './ReadingTip';

export function App() {
  const screen = useStore((s) => s.screen);
  const hasSession = useStore((s) => s.session !== null);
  return (
    <>
      {screen === 'play' && hasSession ? <Play /> : <LevelSelect />}
      <ReadingTip />
    </>
  );
}
