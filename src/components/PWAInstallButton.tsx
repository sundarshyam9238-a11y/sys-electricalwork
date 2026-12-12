import {Check, Copy, Download, ExternalLink, MessageCircle, Smartphone, X} from 'lucide-react';
import {useState} from 'react';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {buildWhatsAppShareUrl, copyShareText} from '../lib/whatsapp';

interface PWAInstallButtonProps {
  apkAvailable?: boolean;
  apkDownloadUrl?: string | null;
  openGuide?: boolean;
  onOpenGuideChange?: (open: boolean) => void;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

function resolveSafeApkHref(raw: string | null | undefined, fallbackOrigin: string): string | null {
  if (!raw) {
    return null;
  }
  if (raw === '/api/apk/download') {
    return API_BASE ? `${API_BASE}${raw}` : `${fallbackOrigin}${raw}`;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export function PWAInstallButton({
  apkAvailable = false,
  apkDownloadUrl = null,
  openGuide,
  onOpenGuideChange,
}: PWAInstallButtonProps) {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [internalShowGuide, setInternalShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const showGuide = openGuide !== undefined ? openGuide : internalShowGuide;
  const setShowGuide = (next: boolean) => {
    setInternalShowGuide(next);
    onOpenGuideChange?.(next);
  };

  const currentUrl =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://ais-pre-d73svxztfwy3used37jv27-815592601680.asia-southeast1.run.app';

  const safeApkHref = apkAvailable ? resolveSafeApkHref(apkDownloadUrl, currentUrl) : null;

  if (isInstalled && !safeApkHref && !showGuide) {
    return null;
  }

  const shareTargetUrl = safeApkHref || currentUrl;

  const handleCopyAppUrl = async () => {
    const ok = await copyShareText(shareTargetUrl);
    if (ok) {
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2500);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        {safeApkHref && (
          <a
            href={safeApkHref}
            download="SYS-Electrical-Work.apk"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            <span>Android APK डाउनलोड करें</span>
          </a>
        )}

        {isInstallable && !isInstalled && (
          <button
            type="button"
            onClick={install}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-yellow-400 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-yellow-300 whitespace-nowrap shrink-0"
          >
            <Download className="h-4 w-4" />
            <span>ऐप इंस्टॉल करें</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-yellow-400/40 bg-yellow-400/10 px-3.5 py-2 text-xs font-semibold text-yellow-300 transition hover:bg-yellow-400/20 whitespace-nowrap shrink-0"
        >
          <Smartphone className="h-4 w-4" />
          <span>APK / मोबाइल ऐप गाइड</span>
        </button>
      </div>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="APK और मोबाइल ऐप डाउनलोड जानकारी"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-700 bg-[#0F1F38] p-6 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Smartphone className="h-5 w-5 text-yellow-400" />
                <h3 className="text-base font-bold text-white">
                  मोबाइल ऐप एवं Android APK डाउनलोड
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="बंद करें"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs leading-relaxed text-slate-300">
              {safeApkHref ? (
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/35 p-4">
                  <div className="font-bold text-emerald-300">
                    सीधा Android APK डाउनलोड तैयार है
                  </div>
                  <p className="mt-1 text-slate-200">
                    नीचे बटन दबाकर <code>SYS-Electrical-Work.apk</code> डाउनलोड करें और फोन में
                    खोलकर इंस्टॉल करें (यदि पूछे तो “Install unknown apps” की अनुमति दें)।
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={safeApkHref}
                      download="SYS-Electrical-Work.apk"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                    >
                      <Download className="h-4 w-4" />
                      <span>Android APK डाउनलोड करें</span>
                    </a>
                    <a
                      href={buildWhatsAppShareUrl(
                        `⚡ SYS Electrical Work (जयपुर) Android ऐप डाउनलोड करें:\n${safeApkHref}`
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-500/40 bg-[#091426] px-3.5 py-2 text-xs font-semibold text-emerald-300"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>WhatsApp पर भेजें</span>
                    </a>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-950/30 p-4">
                  <div className="font-bold text-amber-300">
                    APK डाउनलोड अभी सक्रिय क्यों नहीं है?
                  </div>
                  <p className="mt-1 text-slate-200">
                    इस ऑनलाइन सर्वर में Android SDK न होने के कारण अभी कोई <code>.apk</code> फ़ाइल
                    अपलोड या लिंक नहीं की गई है।
                  </p>
                  <p className="mt-1.5 text-slate-300">
                    जैसे ही मालिक <strong>Admin → APK व सुरक्षा</strong> में जाकर तैयार{' '}
                    <code>.apk</code> अपलोड करेंगे या GitHub Release लिंक सेव करेंगे, यहाँ तुरंत
                    डाउनलोड बटन चालू हो जाएगा।
                  </p>
                </div>
              )}

              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/25 p-4">
                <div className="font-bold text-emerald-300">
                  विकल्प 1 · बिना APK के फोन में तुरंत ऐप इंस्टॉल करें (अभी काम करता है)
                </div>
                {isIOS ? (
                  <p className="mt-1.5">
                    नीचे बटन से ऐप को Safari में खोलें, फिर <strong>Share</strong> दबाकर{' '}
                    <strong>Add to Home Screen</strong> चुनें।
                  </p>
                ) : (
                  <p className="mt-1.5">
                    नीचे बटन से ऐप को फोन के Google Chrome में अलग टैब में खोलें, फिर ऊपर{' '}
                    <strong>⋮ मेन्यू → Install app / Add to Home screen</strong> दबाएं।
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {isInstallable && !isInstalled && (
                    <button
                      type="button"
                      onClick={install}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-yellow-400 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300"
                    >
                      <Download className="h-4 w-4" />
                      <span>अभी इंस्टॉल करें</span>
                    </button>
                  )}
                  <a
                    href={currentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-400/50 bg-[#091426] px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/60"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>Chrome / Safari में खोलें</span>
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-800 bg-[#091426] p-4">
                <div className="font-bold text-yellow-400">
                  विकल्प 2 · असली .APK फ़ाइल बनाने और जोड़ने का तरीका
                </div>
                <ol className="mt-2 list-decimal space-y-1.5 pl-4 text-slate-300">
                  <li>
                    कोड को GitHub पर डालें और{' '}
                    <strong>Actions → Build SYS Electrical Work Android APK</strong> चलाएं — यह
                    स्वतः <code>SYS-Electrical-Work.apk</code> तैयार कर देगा।
                  </li>
                  <li>
                    या कंप्यूटर/Android Studio में{' '}
                    <code>npm run build && npx cap sync android && cd android && ./gradlew assembleDebug</code>{' '}
                    चलाकर <code>app-debug.apk</code> बनाएं।
                  </li>
                  <li>
                    अब <strong>मालिक लॉगिन (Admin) → APK व सुरक्षा</strong> में जाकर वह{' '}
                    <code>.apk</code> फ़ाइल अपलोड करें या GitHub Release लिंक सेव करें।
                  </li>
                </ol>
              </div>

              <button
                type="button"
                onClick={handleCopyAppUrl}
                className="flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#091426] px-4 py-2 text-xs font-semibold text-white hover:border-yellow-400/50"
              >
                {copiedUrl ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    <span>डाउनलोड लिंक कॉपी हो गया!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4 text-yellow-400" />
                    <span>
                      {safeApkHref ? 'APK डाउनलोड लिंक कॉपी करें' : 'फोन में खोलने के लिए ऐप लिंक कॉपी करें'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
