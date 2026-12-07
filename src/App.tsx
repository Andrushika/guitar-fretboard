import { useCallback, useEffect, useState } from 'react';
import { Icon, Segmented } from './components/ui';
import type { DrillConfig } from './learn/model';
import { useStore } from './store';
import { DrillView } from './views/DrillView';
import { SettingsView } from './views/SettingsView';
import { ShowView } from './views/ShowView';
import { TestView } from './views/TestView';

type Route = 'show' | 'test' | 'settings' | 'drill';
const ROUTES: Route[] = ['show', 'test', 'settings', 'drill'];

function readRoute(): Route {
  const r = window.location.hash.replace(/^#\/?/, '') as Route;
  return ROUTES.includes(r) ? r : 'show';
}

function useRoute() {
  const [route, setRoute] = useState<Route>(readRoute);
  useEffect(() => {
    const on = () => setRoute(readRoute());
    window.addEventListener('hashchange', on);
    window.addEventListener('popstate', on);
    return () => {
      window.removeEventListener('hashchange', on);
      window.removeEventListener('popstate', on);
    };
  }, []);
  const go = useCallback((r: Route, replace = false) => {
    const url = `#/${r}`;
    if (replace) window.history.replaceState(null, '', url);
    else window.history.pushState(null, '', url);
    setRoute(r);
  }, []);
  return [route, go] as const;
}

function useViewport() {
  const read = () => ({ w: window.innerWidth, h: window.innerHeight });
  const [vp, setVp] = useState(read);
  useEffect(() => {
    const on = () => setVp(read());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return vp;
}

export function App() {
  const { settings } = useStore();
  const [route, go] = useRoute();
  const [drill, setDrill] = useState<{ config: DrillConfig; id: number } | null>(null);
  const [lastMode, setLastMode] = useState<'show' | 'test'>('show');
  const vp = useViewport();
  const orientation = settings.orientation !== 'auto' ? settings.orientation : vp.w < 700 && vp.h > vp.w ? 'vertical' : 'horizontal';

  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'system') delete root.dataset.theme;
    else root.dataset.theme = settings.theme;
  }, [settings.theme]);

  useEffect(() => {
    if (route === 'show' || route === 'test') setLastMode(route);
    // A reload on #/drill has no drill in memory: go back to Test.
    if (route === 'drill' && !drill) go('test', true);
  }, [route, drill, go]);

  const start = (config: DrillConfig) => {
    setDrill((d) => ({ config, id: (d?.id ?? 0) + 1 }));
    if (route !== 'drill') go('drill');
  };

  if (route === 'drill' && drill)
    return (
      <div className="app in-drill">
        <DrillView key={drill.id} config={drill.config} orientation={orientation} onExit={() => go('test', true)} />
      </div>
    );

  const mode = route === 'settings' ? null : (route as 'show' | 'test');
  return (
    <div className="app">
      <header className="topbar">
        <a className="brand" href="#/show" aria-label="Fretboard home" onClick={(e) => (e.preventDefault(), go('show'))}>
          <img src="./icons/icon.svg" alt="" width={30} height={30} />
        </a>
        <Segmented
          label="Mode"
          className={`main-mode ${mode ? '' : 'none'}`}
          value={mode ?? lastMode}
          onChange={(v) => go(v)}
          options={[
            { value: 'show', label: <><Icon name="show" size={20} /> Show</> },
            { value: 'test', label: <><Icon name="test" size={20} /> Test</> },
          ]}
        />
        <button
          type="button"
          className={`icon-btn ${route === 'settings' ? 'on' : ''}`}
          aria-label="Settings"
          title="Settings"
          onClick={() => (route === 'settings' ? go(lastMode) : go('settings'))}
        >
          <Icon name={route === 'settings' ? 'close' : 'settings'} />
        </button>
      </header>

      <main className="main">
        {route === 'show' && <ShowView orientation={orientation} />}
        {route === 'test' && <TestView orientation={orientation} onStart={start} />}
        {route === 'settings' && <SettingsView />}
      </main>
    </div>
  );
}
