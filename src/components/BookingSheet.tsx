import {
  Calendar,
  CheckSquare,
  Clock,
  ExternalLink,
  LocateFixed,
  MapPin,
  ShieldCheck,
  Square,
  X,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  getNext7Days,
  JAIPUR_AREAS,
  TIME_SLOTS,
  VISITING_CHARGE,
} from '../constants/jaipurData';
import {api} from '../lib/api';
import type {Booking, ServiceItem, SessionUser} from '../types';

interface BookingSheetProps {
  service: ServiceItem | null;
  user: SessionUser | null;
  selectedArea: string;
  initialNotes?: string;
  onClose: () => void;
  onRequireLogin: () => void;
  onOpenPolicies: (section: 'terms' | 'recovery') => void;
  onBooked: (booking: Booking) => void;
}

export function BookingSheet({
  service,
  user,
  selectedArea,
  initialNotes,
  onClose,
  onRequireLogin,
  onOpenPolicies,
  onBooked,
}: BookingSheetProps) {
  const days = useMemo(() => getNext7Days(), []);
  const customerUser = user?.role === 'customer' ? user : null;

  const [customerName, setCustomerName] = useState(customerUser?.name || '');
  const [area, setArea] = useState(customerUser?.defaultArea || selectedArea || JAIPUR_AREAS[0]);
  const [address, setAddress] = useState(customerUser?.defaultAddress || '');
  const [landmark, setLandmark] = useState('');
  const [locationLabel, setLocationLabel] = useState(customerUser?.defaultLocationLabel || '');
  const [locationLat, setLocationLat] = useState<number | undefined>(
    customerUser?.defaultLocationLat
  );
  const [locationLng, setLocationLng] = useState<number | undefined>(
    customerUser?.defaultLocationLng
  );
  const [locating, setLocating] = useState(false);
  const [locationMsg, setLocationMsg] = useState<string | null>(null);
  const [date, setDate] = useState(days[0]?.iso || '');
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]);
  const [notes, setNotes] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (service) {
      setTermsAccepted(false);
      setError(null);
      setLocationMsg(null);
      setNotes(initialNotes || '');
      setArea(customerUser?.defaultArea || selectedArea || JAIPUR_AREAS[0]);
    }
  }, [service, selectedArea, initialNotes, customerUser?.defaultArea]);

  useEffect(() => {
    if (customerUser) {
      if (!customerName && customerUser.name) {
        setCustomerName(customerUser.name);
      }
      if (!address && customerUser.defaultAddress) {
        setAddress(customerUser.defaultAddress);
      }
      if (!locationLabel && customerUser.defaultLocationLabel) {
        setLocationLabel(customerUser.defaultLocationLabel);
      }
      if (
        locationLat === undefined &&
        customerUser.defaultLocationLat !== undefined &&
        customerUser.defaultLocationLng !== undefined
      ) {
        setLocationLat(customerUser.defaultLocationLat);
        setLocationLng(customerUser.defaultLocationLng);
      }
    }
  }, [customerUser, customerName, address, locationLabel, locationLat]);

  const handleDetectLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationMsg('आपके डिवाइस/ब्राउज़र में GPS लोकेशन सपोर्ट उपलब्ध नहीं है। कृपया नीचे कस्टम लोकेशन लिखें।');
      return;
    }
    setLocating(true);
    setLocationMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setLocationLat(lat);
        setLocationLng(lng);
        if (!locationLabel) {
          setLocationLabel(`GPS पिन (${lat}, ${lng})`);
        }
        setLocationMsg('आपकी सटीक GPS लोकेशन सफलतापूर्वक जुड़ गई है।');
        setLocating(false);
      },
      () => {
        setLocationMsg('GPS अनुमति नहीं मिली। कृपया ब्राउज़र/फोन में Location चालू करें या नीचे कस्टम लोकेशन नाम लिखें।');
        setLocating(false);
      },
      {enableHighAccuracy: true, timeout: 10000, maximumAge: 60000}
    );
  };

  if (!service) {
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerUser) {
      onRequireLogin();
      return;
    }
    if (!termsAccepted) {
      setError('कृपया बुकिंग से पहले नियम एवं शर्तों से सहमति दें।');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await api.createBooking({
        serviceId: service.id,
        customerName: customerName.trim() || customerUser.name,
        area,
        address,
        landmark,
        locationLat,
        locationLng,
        locationLabel: locationLabel.trim() || undefined,
        date,
        timeSlot,
        notes,
        termsAccepted: true,
        visitingAdjusted: true,
      });
      onBooked(res.booking);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'बुकिंग करने में समस्या आई।');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="सेवा बुकिंग फॉर्म"
    >
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-t-3xl border border-slate-700/80 bg-[#0F1F38] text-slate-100 shadow-2xl md:rounded-3xl">
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-600 md:hidden" />

        <div className="flex items-start justify-between border-b border-slate-800 px-6 py-4">
          <div className="pr-4">
            <div className="text-xs font-medium text-yellow-400">
              {service.categoryHi} · {service.durationHi}
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-white">{service.nameHi}</h2>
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

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {!customerUser && (
            <div className="flex flex-col gap-3 rounded-2xl border border-yellow-400/40 bg-yellow-400/10 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-xs leading-relaxed text-yellow-100">
                बुकिंग कन्फर्म करने के लिए कृपया अपने मोबाइल नंबर और OTP से लॉगिन करें।
              </div>
              <button
                type="button"
                onClick={onRequireLogin}
                className="min-h-[44px] shrink-0 rounded-xl bg-yellow-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300"
              >
                मोबाइल OTP लॉगिन
              </button>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-400/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">ग्राहक का नाम *</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="आपका पूरा नाम"
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-sm text-white placeholder-slate-500 focus:border-yellow-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-yellow-400" />
                <span>जयपुर / आसपास क्षेत्र चुनें *</span>
              </label>
              <select
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-sm text-white focus:border-yellow-400 focus:outline-none"
              >
                {JAIPUR_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-300">
                मकान नंबर / गली / कॉलोनी का पूरा पता *
              </label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="उदा. प्लॉट 42, सेक्टर 5, मालवीय नगर"
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-sm text-white placeholder-slate-500 focus:border-yellow-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">
                नज़दीकी पहचान (Landmark)
              </label>
              <input
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="उदा. गौरव टावर के पास"
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-sm text-white placeholder-slate-500 focus:border-yellow-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Customer Live GPS / Custom Location Box */}
          <div className="rounded-2xl border border-slate-700/80 bg-[#091426] p-4">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-1.5 text-xs font-bold text-yellow-400">
                  <LocateFixed className="h-4 w-4" />
                  <span>ग्राहक की लोकेशन जोड़ें (GPS / पिन पता)</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  ताकि इलेक्ट्रिशियन सीधे आपकी सही लोकेशन पर पहुंच सके
                </p>
              </div>
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={locating}
                className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-xl border border-yellow-400/40 bg-yellow-400/15 px-3.5 py-2 text-xs font-bold text-yellow-300 transition hover:bg-yellow-400/25 disabled:opacity-50 whitespace-nowrap"
              >
                <LocateFixed className="h-4 w-4" />
                <span>{locating ? 'लोकेशन खोजी जा रही है...' : 'मेरी लाइव लोकेशन जोड़ें'}</span>
              </button>
            </div>

            {locationMsg && (
              <p className="mt-2.5 text-xs text-yellow-200">{locationMsg}</p>
            )}

            <div className="mt-3 space-y-2.5">
              <input
                type="text"
                value={locationLabel}
                onChange={(e) => setLocationLabel(e.target.value)}
                placeholder="अपनी लोकेशन / मोहल्ला / मैप पिन लिखें (उदा. वैशाली नगर, आम्रपाली सर्किल)"
                className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#0F1F38] px-3.5 text-xs text-white placeholder-slate-500 focus:border-yellow-400 focus:outline-none"
              />

              {locationLat !== undefined && locationLng !== undefined && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/25 px-3 py-2 text-[11px]">
                  <span className="font-mono text-emerald-300">
                    GPS संलग्न: {locationLat}, {locationLng}
                  </span>
                  <div className="flex items-center gap-3">
                    <a
                      href={`https://www.google.com/maps?q=${locationLat},${locationLng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-yellow-400 hover:underline"
                    >
                      <span>मैप पर देखें</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setLocationLat(undefined);
                        setLocationLng(undefined);
                        setLocationMsg(null);
                      }}
                      className="text-slate-400 hover:text-red-300"
                    >
                      हटाएं
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Calendar className="h-3.5 w-3.5 text-yellow-400" />
              <span>तारीख चुनें *</span>
            </label>
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {days.map((d) => {
                const active = date === d.iso;
                return (
                  <button
                    key={d.iso}
                    type="button"
                    onClick={() => setDate(d.iso)}
                    className={`flex min-h-[58px] min-w-[68px] shrink-0 flex-col items-center justify-center rounded-xl border px-3 py-2 text-xs transition ${
                      active
                        ? 'border-yellow-400 bg-yellow-400 font-bold text-slate-950'
                        : 'border-slate-700 bg-[#091426] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span>{d.dayShort}</span>
                    <span className="mt-0.5 font-mono text-sm font-bold">
                      {d.dateNum} {d.monthShort}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <Clock className="h-3.5 w-3.5 text-yellow-400" />
              <span>समय स्लॉट चुनें *</span>
            </label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {TIME_SLOTS.map((slot) => {
                const active = timeSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setTimeSlot(slot)}
                    className={`min-h-[44px] rounded-xl border px-2.5 py-2 font-mono text-[11px] font-semibold transition ${
                      active
                        ? 'border-yellow-400 bg-yellow-400/15 text-yellow-300'
                        : 'border-slate-700 bg-[#091426] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {slot}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300">
              समस्या का संक्षिप्त विवरण (वैकल्पिक)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="उदा. मेन MCB बार-बार ट्रिप हो रही है या नया फैन लगवाना है..."
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#091426] p-3 text-sm text-white placeholder-slate-500 focus:border-yellow-400 focus:outline-none"
            />
          </div>

          {/* Transparent ₹199 Visiting Fee Adjustment Box */}
          <div className="rounded-2xl border border-slate-700/80 bg-[#091426] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-yellow-400">
              <ShieldCheck className="h-4 w-4" />
              <span>पारदर्शी बिल सारांश (₹199 विजिटिंग चार्ज समायोजन)</span>
            </div>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between text-slate-300">
                <span>अनुमानित सेवा शुल्क</span>
                <span className="font-mono font-semibold text-white">₹{service.price}</span>
              </div>
              <div className="flex items-center justify-between text-slate-300">
                <span>विजिटिंग एवं जांच शुल्क</span>
                <span className="font-mono text-slate-200">+₹{VISITING_CHARGE}</span>
              </div>
              <div className="flex items-center justify-between text-emerald-400">
                <span>सेवा लेने पर विजिटिंग चार्ज समायोजन</span>
                <span className="font-mono font-semibold">-₹{VISITING_CHARGE}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-800 pt-2 text-sm font-bold text-white">
                <span>अनुमानित अंतिम देय बिल</span>
                <span className="font-mono text-base text-yellow-400">₹{service.price}</span>
              </div>
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-slate-400">
              नोट: यदि आप केवल जांच करवाकर सेवा नहीं लेते हैं, तो ₹199 विजिटिंग शुल्क देय होगा।
            </p>
          </div>

          {/* Mandatory Terms & Conditions Acceptance */}
          <div className="rounded-2xl border border-slate-700/80 bg-[#091426]/60 p-3.5">
            <button
              type="button"
              onClick={() => setTermsAccepted((v) => !v)}
              className="flex w-full items-start gap-3 text-left"
            >
              {termsAccepted ? (
                <CheckSquare className="mt-0.5 h-5 w-5 shrink-0 text-yellow-400" />
              ) : (
                <Square className="mt-0.5 h-5 w-5 shrink-0 text-slate-400" />
              )}
              <span className="text-xs leading-relaxed text-slate-200">
                मैं <strong>SYS Electrical Work</strong> की सभी{' '}
                <span className="text-yellow-300 underline">बुकिंग शर्तों</span>, ₹199 विजिटिंग
                चार्ज समायोजन नीति और निष्पक्ष भुगतान एवं बकाया बिल नीति से सहमत हूँ।
              </span>
            </button>
            <div className="mt-2 flex flex-wrap gap-4 pl-8 text-xs">
              <button
                type="button"
                onClick={() => onOpenPolicies('terms')}
                className="font-medium text-yellow-400 hover:underline"
              >
                बुकिंग शर्तें पढ़ें
              </button>
              <button
                type="button"
                onClick={() => onOpenPolicies('recovery')}
                className="font-medium text-slate-300 hover:text-yellow-300 hover:underline"
              >
                भुगतान व वैधानिक वसूली नीति देखें
              </button>
            </div>
          </div>

          <div className="pb-2">
            <button
              type="submit"
              disabled={loading || (Boolean(customerUser) && !termsAccepted)}
              className="w-full min-h-[48px] rounded-xl bg-yellow-400 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-yellow-300 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {!customerUser
                ? 'मोबाइल OTP से लॉगिन करके बुक करें'
                : loading
                  ? 'बुकिंग कन्फर्म हो रही है...'
                  : `बुकिंग कन्फर्म करें · ₹${service.price}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
