import {CheckCircle2, FileText, Scale, ShieldCheck, X} from 'lucide-react';
import {BOOKING_TERMS_HI, FAIR_PAYMENT_POLICY_HI} from '../constants/jaipurData';

interface PoliciesModalProps {
  open: boolean;
  onClose: () => void;
  initialSection?: 'terms' | 'recovery';
}

export function PoliciesModal({open, onClose, initialSection = 'terms'}: PoliciesModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm md:items-center md:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="नियम एवं भुगतान नीति"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-t-3xl border border-slate-700/70 bg-[#0F1F38] text-slate-100 shadow-2xl md:rounded-3xl">
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-600 md:hidden" />

        <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-yellow-400/15 text-yellow-400">
              {initialSection === 'recovery' ? (
                <Scale className="h-5 w-5" />
              ) : (
                <FileText className="h-5 w-5" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                बुकिंग शर्तें एवं निष्पक्ष भुगतान नीति
              </h2>
              <p className="text-xs text-slate-400">SYS Electrical Work · जयपुर एवं आसपास क्षेत्र</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-800 hover:text-white"
            aria-label="बंद करें"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto px-6 py-5 text-sm leading-relaxed text-slate-300">
          <section className="rounded-2xl border border-yellow-400/30 bg-[#091426] p-4">
            <div className="flex items-center gap-2 font-bold text-yellow-400">
              <ShieldCheck className="h-5 w-5 shrink-0" />
              <span>₹199 विजिटिंग चार्ज एवं समायोजन नियम</span>
            </div>
            <p className="mt-2 text-slate-200">
              इलेक्ट्रिशियन द्वारा आपके पते पर आकर जांच करने का विजिटिंग शुल्क{' '}
              <strong className="font-mono text-yellow-400">₹199</strong> है। यदि आप जांच के बाद
              हमारी सेवा लेते हैं, तो यह पूरे{' '}
              <strong className="font-mono text-yellow-400">₹199</strong> आपके अंतिम सेवा बिल में
              समायोजित (कम) कर दिए जाएंगे।
            </p>
          </section>

          <section>
            <h3 className="text-base font-bold text-white">1. बुकिंग के नियम एवं शर्तें</h3>
            <ul className="mt-3 space-y-2.5">
              {BOOKING_TERMS_HI.map((term, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-yellow-400" />
                  <span>{term}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="border-t border-slate-800 pt-5">
            <h3 className="text-base font-bold text-white">
              2. निष्पक्ष भुगतान नीति एवं बकाया बिल हेतु वैधानिक वसूली प्रक्रिया
            </h3>
            <p className="mt-2 text-slate-300">{FAIR_PAYMENT_POLICY_HI.intro}</p>
            <ul className="mt-3 space-y-2">
              {FAIR_PAYMENT_POLICY_HI.principles.map((p, idx) => (
                <li key={idx} className="flex items-start gap-2.5 text-slate-300">
                  <span className="font-mono text-xs font-bold text-yellow-400">0{idx + 1}.</span>
                  <span>{p}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-3">
              {FAIR_PAYMENT_POLICY_HI.recoverySteps.map((item) => (
                <div
                  key={item.step}
                  className="rounded-xl border border-slate-700/70 bg-[#091426]/80 p-3.5"
                >
                  <div className="text-xs font-bold text-yellow-300">{item.step}</div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.detail}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="border-t border-slate-800 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[48px] rounded-xl bg-yellow-400 py-3 text-sm font-bold text-slate-950 transition hover:bg-yellow-300"
          >
            मैं समझ गया / बंद करें
          </button>
        </div>
      </div>
    </div>
  );
}
