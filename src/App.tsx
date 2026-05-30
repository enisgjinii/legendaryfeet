import { lazy, Suspense, useCallback, useState } from 'react';
import type { ViewerState } from './components/scene/SceneCanvas';
import type { SupplyTarget } from './components/scene/AssetModel';
import { DEFAULT_LID_TUNING } from './components/scene/lidTuning';
import { LiquidShell } from './components/ui/LiquidShell';

const SceneCanvas = lazy(() => import('./components/scene/SceneCanvas').then((module) => ({
  default: module.SceneCanvas,
})));

function App() {
  const [viewerState, setViewerState] = useState<ViewerState>('loading');
  const [lastSupplyTarget, setLastSupplyTarget] = useState<string | null>(null);

  const handleClose = useCallback(() => {
    setLastSupplyTarget(null);
  }, []);

  const handleSupplyTarget = useCallback((target: SupplyTarget) => {
    setLastSupplyTarget(target.label);
  }, []);

  return (
    <div className="liquid-app">
      <div className="liquid-backdrop" aria-hidden />

      <div className="liquid-canvas">
        <Suspense fallback={null}>
          <SceneCanvas
            lidTuning={DEFAULT_LID_TUNING}
            rotationEnabled
            onClose={handleClose}
            onSupplyTargetClear={() => setLastSupplyTarget(null)}
            onSupplyTarget={handleSupplyTarget}
            onStateChange={setViewerState}
          />
        </Suspense>
      </div>

      <LiquidShell
        lastSupplyTarget={lastSupplyTarget}
        viewerState={viewerState}
      />
    </div>
  );
}

export default App;
