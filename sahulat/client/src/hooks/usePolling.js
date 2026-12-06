import { useEffect, useRef } from 'react';

// Runs `fn` now and then every `ms` while the tab is visible. Used for live updates (no sockets).
export default function usePolling(fn, ms = 5000, deps = []) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const run = () => {
      if (document.hidden) return;
      Promise.resolve(ref.current()).catch(() => {});
    };
    run();
    const id = setInterval(run, ms);
    const onVisible = () => { if (!document.hidden) run(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVisible); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms, ...deps]);
}
