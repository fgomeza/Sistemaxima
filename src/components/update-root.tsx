'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { reload } from '@/lib/reload';
import { UPDATE_CHECK_EVENT } from '@/lib/update';

const HOME = '/';

// Silent updates. Installed to the home screen, the app is paused rather than restarted, so it
// can run an old build for days (a real restart already loads the new one). It asks which build
// is deployed whenever it goes to the background or comes back, and applies a new one only at
// moments that cost nothing:
// - going to the background on Inicio: reload while hidden, so it is already new on return;
// - navigating to Inicio: the user is changing screens anyway.
// Never on resume (it would make opening the app slower) and never on another page, so nothing
// in progress, like Registrar horas, is lost.
export function UpdateRoot() {
  const path = usePathname();
  const pathRef = useRef(path);
  const pending = useRef(false);

  useEffect(() => {
    const onHomeAndHidden = () => pathRef.current === HOME && document.visibilityState === 'hidden';

    const check = () => {
      fetch('/version.json', { cache: 'no-store' })
        .then((r) => r.json())
        .then((v: { build?: unknown }) => {
          if (typeof v.build !== 'string' || v.build === process.env.APP_BUILD_ID) return;
          pending.current = true;
          if (onHomeAndHidden()) reload();
        })
        .catch(() => {}); // Offline or a bad answer: keep the running version.
    };

    const onVisibility = () => {
      if (pending.current && onHomeAndHidden()) reload();
      else check();
    };

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener(UPDATE_CHECK_EVENT, check);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener(UPDATE_CHECK_EVENT, check);
    };
  }, []);

  useEffect(() => {
    const previous = pathRef.current;
    pathRef.current = path;
    if (pending.current && path === HOME && previous !== HOME) reload();
  }, [path]);

  return null;
}
