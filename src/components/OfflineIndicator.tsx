import {WifiOff} from 'lucide-react';
import {useOnlineStatus} from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      className="fixed bottom-20 left-4 right-4 z-50 mx-auto flex max-w-md items-center gap-2.5 rounded-xl border border-amber-400/40 bg-amber-500 px-4 py-2.5 text-xs font-semibold text-slate-950 shadow-xl md:bottom-6"
    >
      <WifiOff className="h-4 w-4 shrink-0" />
      <span>ऑफ़लाइन मोड — कैश किया गया डेटा दिखाया जा रहा है।</span>
    </div>
  );
}
