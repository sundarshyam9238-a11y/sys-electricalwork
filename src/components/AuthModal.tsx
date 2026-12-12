import {KeyRound, Lock, Phone, Shield, UserCheck, X} from 'lucide-react';
import {useEffect, useState} from 'react';
import {api, setAuthToken} from '../lib/api';
import type {SessionUser} from '../types';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  initialMode?: 'customer' | 'admin';
  adminConfigured: boolean;
  adminEnvManaged: boolean;
  onAuthenticated: (user: SessionUser) => void;
}

export function AuthModal({
  open,
  onClose,
  initialMode = 'customer',
  adminConfigured,
  adminEnvManaged,
  onAuthenticated,
}: AuthModalProps) {
  const [mode, setMode] = useState<'customer' | 'admin'>(initialMode);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
    }
  }, [open, initialMode]);

  // Customer OTP states
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [previewOtpHint, setPreviewOtpHint] = useState<string | null>(null);

  // Owner Admin states
  const [ownerName, setOwnerName] = useState('SYS Electrical Work (मालिक)');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [passcode, setPasscode] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) {
    return null;
  }

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.sendOtp(phone);
      setOtpSent(true);
      if (res.previewOtp) {
        setPreviewOtpHint(res.previewOtp);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP भेजने में समस्या आई।');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await api.verifyOtp(phone, otp, name);
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP सत्यापन विफल रहा।');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res =
        !adminConfigured && !adminEnvManaged
          ? await api.claimAdmin(ownerName, ownerPhone, passcode)
          : await api.loginAdmin(ownerPhone, passcode);
      setAuthToken(res.token);
      onAuthenticated(res.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'एडमिन लॉगिन विफल रहा।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="खाता लॉगिन"
    >
      <div className="w-full max-w-md rounded-t-3xl border border-slate-700/80 bg-[#0F1F38] p-6 text-slate-100 shadow-2xl md:rounded-3xl">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-600 md:hidden" />

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-white">SYS Electrical Work लॉगिन</h2>
            <p className="text-xs text-slate-400">सुरक्षित मोबाइल OTP एवं मालिक नियंत्रण</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="बंद करें"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-1 rounded-xl bg-[#091426] p-1">
          <button
            type="button"
            onClick={() => {
              setMode('customer');
              setError(null);
            }}
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
              mode === 'customer'
                ? 'bg-yellow-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            ग्राहक मोबाइल OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('admin');
              setError(null);
            }}
            className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-semibold transition whitespace-nowrap ${
              mode === 'admin'
                ? 'bg-yellow-400 text-slate-950 shadow-sm'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            मालिक (Single Admin)
          </button>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-400/40 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
            {error}
          </div>
        )}

        {mode === 'customer' ? (
          !otpSent ? (
            <form onSubmit={handleSendOtp} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  आपका नाम (वैकल्पिक)
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="उदा. अमित शर्मा"
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-sm text-white placeholder-slate-500 focus:border-yellow-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  10 अंकों का मोबाइल नंबर *
                </label>
                <div className="mt-1.5 flex items-center rounded-xl border border-slate-700 bg-[#091426] focus-within:border-yellow-400">
                  <span className="flex items-center gap-1.5 border-r border-slate-700 px-3 text-sm font-mono text-slate-400">
                    <Phone className="h-4 w-4 text-yellow-400" />
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                    placeholder="98XXXXXXXX"
                    className="w-full min-h-[46px] bg-transparent px-3.5 font-mono text-sm text-white placeholder-slate-500 focus:outline-none"
                  />
                </div>
              </div>
              <button
                type="submit"
                disabled={loading || phone.length !== 10}
                className="w-full min-h-[48px] rounded-xl bg-yellow-400 py-3 text-sm font-bold text-slate-950 transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? 'OTP भेजा जा रहा है...' : 'OTP प्राप्त करें'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
              {previewOtpHint && (
                <div className="rounded-xl border border-yellow-400/40 bg-yellow-400/10 p-3 text-xs text-yellow-200">
                  टेस्टिंग प्रीव्यू OTP:{' '}
                  <strong className="font-mono text-base text-yellow-400">{previewOtpHint}</strong>
                </div>
              )}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>+91 {phone} पर भेजा गया 6-अंकीय OTP</span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(false);
                      setOtp('');
                      setPreviewOtpHint(null);
                    }}
                    className="font-medium text-yellow-400 hover:underline"
                  >
                    नंबर बदलें
                  </button>
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                  placeholder="6 अंकों का OTP दर्ज करें"
                  className="mt-2 w-full min-h-[48px] rounded-xl border border-slate-700 bg-[#091426] px-4 text-center font-mono text-lg tracking-[0.35em] text-white placeholder:text-xs placeholder:tracking-normal placeholder:text-slate-500 focus:border-yellow-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-yellow-400 py-3 text-sm font-bold text-slate-950 transition hover:bg-yellow-300 disabled:opacity-50"
              >
                <UserCheck className="h-4 w-4" />
                <span>{loading ? 'सत्यापन हो रहा है...' : 'OTP सत्यापित करें और लॉगिन करें'}</span>
              </button>
            </form>
          )
        ) : (
          <form onSubmit={handleAdminSubmit} className="mt-5 space-y-4">
            <div className="rounded-xl border border-slate-700/80 bg-[#091426] p-3 text-xs leading-relaxed text-slate-300">
              <div className="flex items-center gap-2 font-semibold text-yellow-400">
                <Shield className="h-4 w-4 shrink-0" />
                <span>एकल मालिक नियंत्रण (Single Admin Account)</span>
              </div>
              <p className="mt-1">
                {!adminConfigured && !adminEnvManaged
                  ? 'पहली बार मालिक का मोबाइल नंबर और पासवर्ड सेटअप करें। एक बार सेटअप होने के बाद दूसरा एडमिन खाता नहीं बन सकेगा।'
                  : 'एडमिन पैनल खोलने के लिए मालिक का पंजीकृत मोबाइल नंबर और पासवर्ड दर्ज करें।'}
              </p>
            </div>

            {!adminConfigured && !adminEnvManaged && (
              <div>
                <label className="block text-xs font-medium text-slate-300">
                  मालिक / व्यवसाय का नाम
                </label>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-sm text-white focus:border-yellow-400 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-300">
                मालिक का मोबाइल नंबर *
              </label>
              <div className="mt-1.5 flex items-center rounded-xl border border-slate-700 bg-[#091426] focus-within:border-yellow-400">
                <span className="flex items-center gap-1.5 border-r border-slate-700 px-3 text-sm font-mono text-slate-400">
                  <Phone className="h-4 w-4 text-yellow-400" />
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="98XXXXXXXX"
                  className="w-full min-h-[46px] bg-transparent px-3.5 font-mono text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300">
                {!adminConfigured && !adminEnvManaged
                  ? 'मालिक का पासवर्ड सेट करें (कम से कम 6 अक्षर/अंक) *'
                  : 'मालिक का पासवर्ड दर्ज करें *'}
              </label>
              <div className="mt-1.5 flex items-center rounded-xl border border-slate-700 bg-[#091426] focus-within:border-yellow-400">
                <span className="px-3 text-yellow-400">
                  <KeyRound className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="••••••••"
                  className="w-full min-h-[46px] bg-transparent pr-3.5 text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || ownerPhone.length !== 10 || passcode.length < 6}
              className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-yellow-400 py-3 text-sm font-bold text-slate-950 transition hover:bg-yellow-300 disabled:opacity-50"
            >
              <Lock className="h-4 w-4" />
              <span>
                {loading
                  ? 'सत्यापन जारी...'
                  : !adminConfigured && !adminEnvManaged
                    ? 'मालिक मोबाइल व पासवर्ड सेट करें'
                    : 'एडमिन पैनल खोलें'}
              </span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
