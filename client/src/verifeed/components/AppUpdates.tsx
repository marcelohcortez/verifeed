import React, { useEffect, useState } from 'react';
import { Download, RefreshCw } from 'lucide-react';
import { AppUpdate, checkForUpdate } from '../../lib/appUpdate';
import { APP_VERSION } from '../../lib/appVersion';
import { isNative } from '../../lib/native';
import { Button } from './ui';

const DISMISSED_KEY = 'verifeed-dismissed-update';
const dismissedVersion = () => { try { return localStorage.getItem(DISMISSED_KEY); } catch { return null; } };

// A bar at the top of the Android app when a newer version has been released. It checks once each time
// the app opens, stays quiet when offline, and "Later" hides that version until an even newer one appears.
// Nothing shows on the website, which is always the latest version.
export const UpdateBanner: React.FC = () => {
  const [update, setUpdate] = useState<AppUpdate | null>(null);

  useEffect(() => {
    if (!isNative()) return;
    let cancelled = false;
    checkForUpdate()
      .then((found) => { if (!cancelled && found && found.version !== dismissedVersion()) setUpdate(found); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, []);

  if (!update) return null;

  const later = () => {
    try { localStorage.setItem(DISMISSED_KEY, update.version); } catch { /* the banner returns next time */ }
    setUpdate(null);
  };

  return (
    <div role="status" className="mb-5 flex items-center justify-between gap-3 rounded-lg bg-[#1D4ED8] px-4 py-3 text-sm font-medium text-white">
      <span>VeriFeed {update.version} is available.</span>
      <span className="flex items-center gap-4 shrink-0">
        <a href={update.apkUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">Download</a>
        <button type="button" onClick={later} className="opacity-90 hover:opacity-100 cursor-pointer">Later</button>
      </span>
    </div>
  );
};

// Settings card: the installed version, and a manual check in the Android app.
export const AboutCard: React.FC = () => {
  const [checking, setChecking] = useState(false);
  const [update, setUpdate] = useState<AppUpdate | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const native = isNative();

  const check = async () => {
    setChecking(true);
    setMessage(null);
    setUpdate(null);
    try {
      const found = await checkForUpdate();
      if (found) setUpdate(found);
      else setMessage('No newer version found.');
    } catch {
      setMessage('Could not check for updates. Try again later.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <section className="bg-white dark:bg-[#14161B] border border-[#E6E4DF] dark:border-[#232730] rounded-xl p-5 sm:p-6 space-y-3">
      <h2 className="font-serif text-lg font-semibold text-[#141413] dark:text-[#F3F4F6]">About</h2>
      <p className="text-sm text-[#5E5C56] dark:text-[#9CA3AF]">VeriFeed version {APP_VERSION} · {native ? 'Android app' : 'Web'}</p>
      {native && (
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" loading={checking} icon={<RefreshCw className="w-3.5 h-3.5" />} onClick={check}>Check for updates</Button>
          {update && (
            <a href={update.apkUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] dark:text-[#60A5FA] underline underline-offset-2">
              <Download className="w-4 h-4" />Download {update.version}
            </a>
          )}
          {message && <span className="text-xs text-[#5E5C56] dark:text-[#9CA3AF]" role="status">{message}</span>}
        </div>
      )}
    </section>
  );
};
