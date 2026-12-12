import {
  AlertTriangle,
  BatteryCharging,
  Building2,
  Cable,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  FileText,
  Gauge,
  Lightbulb,
  MapPin,
  MessageCircle,
  MessageSquarePlus,
  PhoneCall,
  Plug,
  Receipt,
  Scale,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  Smartphone,
  Star,
  Sun,
  ToggleRight,
  Video,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {useEffect, useMemo, useState} from 'react';
import {
  BOOKING_STATUS_LABEL,
  COMPLAINT_STATUS_LABEL,
  formatHindiDate,
  getBookingWarrantySummary,
  JAIPUR_AREAS,
  PAYMENT_STATUS_LABEL,
  RECOVERY_STAGE_LABEL,
  VISITING_CHARGE,
  WARRANTY_CLAIM_STATUS_LABEL,
} from '../constants/jaipurData';
import {api, resolveMediaUrl} from '../lib/api';
import {
  buildBookingWhatsAppText,
  buildInvoiceWhatsAppText,
  buildWhatsAppShareUrl,
  copyShareText,
} from '../lib/whatsapp';
import type {
  Booking,
  Complaint,
  Review,
  ServiceItem,
  SessionUser,
  WorkMedia,
} from '../types';
import {CostCalculator} from './CostCalculator';

function renderServiceIcon(iconKey: string) {
  switch (iconKey) {
    case 'shield':
      return <Shield className="h-5 w-5 text-yellow-400" />;
    case 'cable':
      return <Cable className="h-5 w-5 text-yellow-400" />;
    case 'battery':
      return <BatteryCharging className="h-5 w-5 text-yellow-400" />;
    case 'lightbulb':
      return <Lightbulb className="h-5 w-5 text-yellow-400" />;
    case 'plug':
      return <Plug className="h-5 w-5 text-yellow-400" />;
    case 'toggle':
      return <ToggleRight className="h-5 w-5 text-yellow-400" />;
    case 'shieldCheck':
      return <ShieldCheck className="h-5 w-5 text-yellow-400" />;
    case 'gauge':
      return <Gauge className="h-5 w-5 text-yellow-400" />;
    case 'wrench':
      return <Wrench className="h-5 w-5 text-yellow-400" />;
    case 'sun':
      return <Sun className="h-5 w-5 text-yellow-400" />;
    case 'building':
      return <Building2 className="h-5 w-5 text-yellow-400" />;
    default:
      return <Zap className="h-5 w-5 text-yellow-400" />;
  }
}

function ImageWithFallback({
  src,
  alt,
  className,
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#0F1F38] to-[#091426] p-4 text-center ${className || ''}`}
      >
        <Zap className="h-8 w-8 text-yellow-400" />
        <span className="mt-2 text-xs font-medium text-slate-300">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

interface HomeViewProps {
  services: ServiceItem[];
  media: WorkMedia[];
  reviews: Review[];
  selectedArea: string;
  emergencyPhone: string;
  onChangeArea: (area: string) => void;
  onSelectService: (service: ServiceItem) => void;
  onSelectCategory?: (category: string) => void;
  onNavigate: (tab: 'home' | 'services' | 'gallery' | 'bookings') => void;
  onOpenPolicies: (section: 'terms' | 'recovery') => void;
  onOpenSOS: () => void;
  onOpenAppDownload?: () => void;
}

export function HomeView({
  services,
  media,
  reviews,
  selectedArea,
  emergencyPhone,
  onChangeArea,
  onSelectService,
  onSelectCategory,
  onNavigate,
  onOpenPolicies,
  onOpenSOS,
  onOpenAppDownload,
}: HomeViewProps) {
  const popularServices = useMemo(() => {
    const pop = services.filter((s) => s.popular);
    return (pop.length >= 3 ? pop : services).slice(0, 6);
  }, [services]);

  const featuredMedia = media.slice(0, 3);
  const avgRating = useMemo(() => {
    if (!reviews.length) {
      return '4.9';
    }
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const [reviewRatingFilter, setReviewRatingFilter] = useState<'all' | '5' | '4plus' | '3below'>(
    'all'
  );
  const [reviewServiceFilter, setReviewServiceFilter] = useState<string>('all');
  const [reviewSort, setReviewSort] = useState<'newest' | 'highest' | 'lowest' | 'replied'>(
    'newest'
  );
  const [showAllReviews, setShowAllReviews] = useState(false);

  const reviewServices = useMemo(() => {
    const set = new Set<string>();
    reviews.forEach((r) => set.add(r.serviceNameHi));
    return Array.from(set);
  }, [reviews]);

  const filteredSortedReviews = useMemo(() => {
    const filtered = reviews.filter((r) => {
      const ratingOk =
        reviewRatingFilter === 'all'
          ? true
          : reviewRatingFilter === '5'
            ? r.rating === 5
            : reviewRatingFilter === '4plus'
              ? r.rating >= 4
              : r.rating <= 3;
      const serviceOk =
        reviewServiceFilter === 'all' || r.serviceNameHi === reviewServiceFilter;
      return ratingOk && serviceOk;
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (reviewSort === 'highest') {
        return b.rating - a.rating || b.createdAt.localeCompare(a.createdAt);
      }
      if (reviewSort === 'lowest') {
        return a.rating - b.rating || b.createdAt.localeCompare(a.createdAt);
      }
      if (reviewSort === 'replied') {
        const aRep = a.adminReplyHi ? 1 : 0;
        const bRep = b.adminReplyHi ? 1 : 0;
        return bRep - aRep || b.createdAt.localeCompare(a.createdAt);
      }
      return b.createdAt.localeCompare(a.createdAt);
    });
    return sorted;
  }, [reviews, reviewRatingFilter, reviewServiceFilter, reviewSort]);

  const visibleReviews = showAllReviews
    ? filteredSortedReviews
    : filteredSortedReviews.slice(0, 3);

  return (
    <div className="space-y-12">
      {/* Urban Company style Hero Split */}
      <section className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 sm:p-8 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-yellow-400">
              <span>SYS Electrical Work</span>
              <span aria-hidden="true">·</span>
              <span>जयपुर एवं आसपास क्षेत्र</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">★ {avgRating}</span>
            </div>

            <h1 className="mt-3 max-w-2xl text-3xl font-extrabold leading-tight tracking-tight text-white [text-wrap:balance] sm:text-4xl lg:text-5xl">
              जयपुर में भरोसेमंद इलेक्ट्रिकल सेवा, अब सीधे आपके घर पर
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              MCB पैनल रिपेयर, फुल हाउस वायरिंग, इनवर्टर सेटअप, AC पॉइंट व लाइट फिटिंग — प्रशिक्षित
              इलेक्ट्रिशियन द्वारा सुरक्षित और गारंटीड कार्य।
            </p>

            {/* Visiting charge ₹199 clear guarantee */}
            <div className="mt-5 rounded-2xl border border-yellow-400/35 bg-[#091426] p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-yellow-400 font-mono text-sm font-extrabold text-slate-950">
                  ₹199
                </div>
                <div>
                  <div className="text-sm font-bold text-white">
                    विजिटिंग चार्ज ₹199 · सेवा लेने पर बिल में 100% समायोजित
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">
                    यदि आप जांच के बाद काम करवाते हैं, तो ₹199 का विजिटिंग चार्ज आपके अंतिम सेवा बिल
                    में एडजस्ट कर दिया जाएगा।
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
                  <MapPin className="h-3.5 w-3.5 text-yellow-400" />
                  <span>अपना जयपुर क्षेत्र चुनें</span>
                </label>
                <select
                  value={selectedArea}
                  onChange={(e) => onChangeArea(e.target.value)}
                  className="w-full min-h-[48px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-sm text-white focus:border-yellow-400 focus:outline-none"
                >
                  {JAIPUR_AREAS.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-yellow-400 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg transition hover:bg-yellow-300 active:scale-[0.99]"
                >
                  <span>तुरंत सेवा बुक करें</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenSOS}
              className="flex w-full min-h-[48px] items-center justify-between gap-3 rounded-xl border border-red-500/45 bg-red-950/40 px-4 py-3 text-left transition hover:bg-red-950/65 active:scale-[0.99]"
            >
              <span className="flex items-center gap-2.5 text-xs font-bold text-red-200 sm:text-sm">
                <PhoneCall className="h-4 w-4 shrink-0 text-red-400" />
                <span>Emergency SOS Electrician · शॉर्ट सर्किट तुरंत कॉल</span>
              </span>
              <span className="rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white whitespace-nowrap shrink-0">
                SOS कॉल
              </span>
            </button>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-slate-400">
              <button
                type="button"
                onClick={() => onNavigate('gallery')}
                className="font-medium text-slate-200 underline-offset-4 hover:text-yellow-400 hover:underline"
              >
                हमारा वास्तविक कार्य देखें
              </button>
              <button
                type="button"
                onClick={() => onOpenPolicies('terms')}
                className="font-medium text-slate-200 underline-offset-4 hover:text-yellow-400 hover:underline"
              >
                बुकिंग नियम व शर्तें
              </button>
              <button
                type="button"
                onClick={() => onOpenPolicies('recovery')}
                className="font-medium text-slate-200 underline-offset-4 hover:text-yellow-400 hover:underline"
              >
                निष्पक्ष भुगतान नीति
              </button>
              {onOpenAppDownload && (
                <button
                  type="button"
                  onClick={onOpenAppDownload}
                  className="inline-flex items-center gap-1.5 font-semibold text-yellow-300 underline-offset-4 hover:text-yellow-200 hover:underline"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>मोबाइल ऐप / APK डाउनलोड</span>
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="relative min-h-[260px] overflow-hidden rounded-3xl border border-slate-800 bg-[#0F1F38] lg:col-span-5">
          <ImageWithFallback
            src="/src/assets/images/hero_sys_electrician_1797086559562.jpg"
            alt="SYS Electrical Work प्रमाणित इलेक्ट्रिशियन जयपुर"
            className="h-full w-full object-cover lg:h-full"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#091426] via-[#091426]/30 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5">
            <div className="text-xs font-semibold text-yellow-400">
              प्रशिक्षित व सत्यापित तकनीकी टीम
            </div>
            <div className="mt-1 text-base font-bold text-white">
              आधुनिक डिजिटल टूल्स से सटीक फॉल्ट जांच
            </div>
          </div>
        </div>
      </section>

      {/* 4-Column Trust KPI Strip directly below Hero */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {[
          {value: '18+ क्षेत्र', label: 'पूरे जयपुर व आसपास त्वरित सेवा'},
          {value: '₹199 समायोजित', label: 'सेवा लेने पर विजिटिंग शुल्क माफ़'},
          {value: '30 - 90 दिन', label: 'प्रत्येक कार्य पर सर्विस वारंटी'},
          {value: `${avgRating} / 5.0`, label: 'ग्राहक संतुष्टि रेटिंग'},
        ].map((item) => (
          <div
            key={item.value}
            className="rounded-2xl border border-slate-800 bg-[#0F1F38] p-4 sm:p-5"
          >
            <div className="font-mono text-lg font-bold text-yellow-400 sm:text-xl">
              {item.value}
            </div>
            <div className="mt-1 text-xs leading-relaxed text-slate-300">{item.label}</div>
          </div>
        ))}
      </section>

      {/* Popular Services Grid */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">प्रमुख इलेक्ट्रिकल सेवाएं</h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              तय दरें · विजिटिंग चार्ज ₹199 सेवा लेने पर बिल में समायोजित
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="min-h-[44px] text-xs font-semibold text-yellow-400 hover:underline whitespace-nowrap shrink-0"
          >
            सभी सेवाएं देखें
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {popularServices.map((srv) => (
            <div
              key={srv.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0F1F38] p-5 transition hover:border-yellow-400/40"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#091426] border border-slate-800">
                    {renderServiceIcon(srv.iconKey)}
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-lg font-bold text-white">₹{srv.price}</div>
                    <div className="text-[11px] text-slate-400">शुरुआती शुल्क</div>
                  </div>
                </div>

                <div className="mt-4 text-xs text-slate-400">
                  {srv.categoryHi} <span aria-hidden="true">·</span> {srv.durationHi}
                </div>
                <h3 className="mt-1 text-base font-bold text-white">{srv.nameHi}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{srv.descriptionHi}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                <span className="text-[11px] text-slate-400">{srv.warrantyHi}</span>
                <button
                  type="button"
                  onClick={() => onSelectService(srv)}
                  className="min-h-[44px] rounded-xl bg-yellow-400 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-yellow-300 whitespace-nowrap shrink-0"
                >
                  बुक करें
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Complete Electrical Work Categories Directory */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              सभी प्रकार के इलेक्ट्रिकल कार्य
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              घरेलू, कमर्शियल, सोलर, EV, मोटर पंप व 3-फेज पैनल सहित हर इलेक्ट्रिकल समाधान
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="min-h-[44px] text-xs font-semibold text-yellow-400 hover:underline whitespace-nowrap shrink-0"
          >
            सभी {services.length} सेवाएं देखें
          </button>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {Array.from(new Set(services.map((s) => s.categoryHi))).map((cat) => {
            const itemsInCat = services.filter((s) => s.categoryHi === cat);
            const first = itemsInCat[0];
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  if (onSelectCategory) {
                    onSelectCategory(cat);
                  } else {
                    onNavigate('services');
                  }
                }}
                className="flex min-h-[84px] flex-col justify-between rounded-2xl border border-slate-800 bg-[#0F1F38] p-4 text-left transition hover:border-yellow-400/50"
              >
                <div className="flex items-center justify-between">
                  {renderServiceIcon(first?.iconKey || 'zap')}
                  <span className="font-mono text-xs font-bold text-yellow-400">
                    {itemsInCat.length}
                  </span>
                </div>
                <div className="mt-2.5 text-xs font-bold leading-snug text-white">{cat}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Featured Work Gallery */}
      <section>
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white sm:text-2xl">
              हमारे किए गए कार्य (फोटो एवं वीडियो)
            </h2>
            <p className="mt-1 text-xs text-slate-400 sm:text-sm">
              जयपुर के विभिन्न क्षेत्रों में SYS Electrical Work द्वारा पूर्ण प्रोजेक्ट्स
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('gallery')}
            className="min-h-[44px] text-xs font-semibold text-yellow-400 hover:underline whitespace-nowrap shrink-0"
          >
            पूरी गैलरी देखें
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featuredMedia.map((item) => (
            <div
              key={item.id}
              className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0F1F38]"
            >
              <div className="aspect-[4/3] w-full bg-[#091426]">
                {item.mediaType === 'video' ? (
                  <video
                    src={resolveMediaUrl(item.url)}
                    controls
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageWithFallback
                    src={resolveMediaUrl(item.url)}
                    alt={item.titleHi}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="p-4">
                <div className="text-[11px] text-yellow-400">
                  {item.area} <span aria-hidden="true">·</span> {item.categoryHi}
                </div>
                <h3 className="mt-1 text-sm font-bold text-white">{item.titleHi}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-300">{item.descriptionHi}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Customer Reviews + Fair Payment Policy Split */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">ग्राहकों के अनुभव व समीक्षाएं</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                औसत रेटिंग <span className="font-mono text-yellow-400">{avgRating}</span>{' '}
                <span aria-hidden="true">·</span> कुल{' '}
                <span className="font-mono">{reviews.length}</span> समीक्षाएं
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="min-h-[40px] text-xs font-semibold text-yellow-400 hover:underline whitespace-nowrap shrink-0"
            >
              समीक्षा लिखें
            </button>
          </div>

          {/* Filter & Sort Controls */}
          <div className="mt-4 flex flex-col gap-3 border-b border-slate-800 pb-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  {id: 'all', label: 'सभी'},
                  {id: '5', label: '5 ★'},
                  {id: '4plus', label: '4 ★+'},
                  {id: '3below', label: '3 ★ व कम'},
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setReviewRatingFilter(opt.id)}
                  className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                    reviewRatingFilter === opt.id
                      ? 'bg-yellow-400 text-slate-950'
                      : 'border border-slate-700 bg-[#091426] text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <select
                aria-label="सेवा के अनुसार फ़िल्टर"
                value={reviewServiceFilter}
                onChange={(e) => setReviewServiceFilter(e.target.value)}
                className="min-h-[40px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white focus:border-yellow-400 focus:outline-none"
              >
                <option value="all">सभी सेवाएं</option>
                {reviewServices.map((srv) => (
                  <option key={srv} value={srv}>
                    {srv}
                  </option>
                ))}
              </select>

              <select
                aria-label="समीक्षा क्रम"
                value={reviewSort}
                onChange={(e) =>
                  setReviewSort(e.target.value as 'newest' | 'highest' | 'lowest' | 'replied')
                }
                className="min-h-[40px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white focus:border-yellow-400 focus:outline-none"
              >
                <option value="newest">क्रम: नवीनतम पहले</option>
                <option value="highest">क्रम: उच्चतम रेटिंग</option>
                <option value="lowest">क्रम: न्यूनतम रेटिंग</option>
                <option value="replied">क्रम: मालिक उत्तर सहित</option>
              </select>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {visibleReviews.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-[#091426] p-5 text-center">
                <p className="text-xs text-slate-300">
                  चुने गए फ़िल्टर के अनुसार कोई समीक्षा उपलब्ध नहीं है।
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setReviewRatingFilter('all');
                    setReviewServiceFilter('all');
                    setReviewSort('newest');
                  }}
                  className="mt-3 min-h-[38px] rounded-lg bg-yellow-400/15 px-3.5 py-1.5 text-xs font-semibold text-yellow-300 hover:bg-yellow-400/25"
                >
                  फ़िल्टर रीसेट करें
                </button>
              </div>
            ) : (
              visibleReviews.map((rev) => (
                <div
                  key={rev.id}
                  className="border-b border-slate-800 pb-4 last:border-none last:pb-0"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div className="font-semibold text-white">
                      {rev.customerName}{' '}
                      <span className="font-mono font-normal text-slate-400">
                        · {rev.customerPhoneMasked}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 font-mono text-yellow-400">
                      <Star className="h-3.5 w-3.5 fill-yellow-400" />
                      <span>{rev.rating}.0</span>
                    </div>
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{rev.serviceNameHi}</div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-200">{rev.commentHi}</p>
                  {rev.adminReplyHi && (
                    <p className="mt-2 rounded-xl bg-[#091426] px-3 py-2 text-[11px] text-yellow-200">
                      मालिक का उत्तर: {rev.adminReplyHi}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>

          {filteredSortedReviews.length > 3 && (
            <div className="mt-4 border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={() => setShowAllReviews((prev) => !prev)}
                className="min-h-[40px] text-xs font-semibold text-yellow-400 hover:underline"
              >
                {showAllReviews
                  ? 'कम समीक्षाएं दिखाएं'
                  : `सभी ${filteredSortedReviews.length} समीक्षाएं देखें`}
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-between rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 lg:col-span-5">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-yellow-400">
              <Scale className="h-5 w-5" />
              <span>निष्पक्ष भुगतान एवं वैधानिक वसूली नीति</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-300">
              SYS Electrical Work में हर सेवा का बिल पारदर्शी रहता है। कार्य पूरा होने के बाद
              ग्राहक UPI, कार्ड या नकद भुगतान कर सकते हैं। बकाया बिल की स्थिति में हम केवल सम्मानजनक
              डिजिटल रिमाइंडर, औपचारिक सूचना और आवश्यकता पड़ने पर भारतीय कानून के अंतर्गत वैधानिक
              प्रक्रिया का पालन करते हैं।
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onOpenPolicies('recovery')}
              className="min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-4 py-2 text-xs font-semibold text-white hover:border-yellow-400/50"
            >
              पूरी भुगतान नीति पढ़ें
            </button>
            <button
              type="button"
              onClick={() => onNavigate('bookings')}
              className="min-h-[44px] rounded-xl bg-yellow-400/15 px-4 py-2 text-xs font-semibold text-yellow-300 hover:bg-yellow-400/25"
            >
              शिकायत दर्ज करें
            </button>
          </div>
        </div>
      </section>

      {/* Direct Call Owner Now Floating Action Button */}
      {(() => {
        const digits = emergencyPhone.replace(/\D/g, '');
        const cleanTen =
          digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
        const safeTel = cleanTen.length === 10 ? `+91${cleanTen}` : '+919829000001';
        return (
          <a
            href={`tel:${safeTel}`}
            aria-label="Call Owner Now - मालिक को सीधे कॉल करें"
            className="fixed bottom-20 right-4 z-30 inline-flex min-h-[50px] items-center gap-2.5 rounded-2xl border-2 border-[#091426] bg-yellow-400 px-4 py-2.5 text-slate-950 shadow-2xl transition hover:bg-yellow-300 active:scale-95 md:bottom-6 md:right-6"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#091426] text-yellow-400 shrink-0">
              <PhoneCall className="h-4 w-4" />
            </span>
            <span className="flex flex-col text-left leading-tight">
              <span className="text-xs font-extrabold">Call Owner Now</span>
              <span className="text-[10px] font-bold text-slate-800">
                मालिक को सीधे कॉल करें
              </span>
            </span>
          </a>
        );
      })()}
    </div>
  );
}

export function ServicesView({
  services,
  selectedArea,
  initialCategory,
  ownerWhatsappPhone,
  onChangeArea,
  onSelectService,
  onOpenSOS,
}: {
  services: ServiceItem[];
  selectedArea: string;
  initialCategory?: string;
  ownerWhatsappPhone?: string;
  onChangeArea: (area: string) => void;
  onSelectService: (service: ServiceItem, prefillNotes?: string) => void;
  onOpenSOS: () => void;
}) {
  const [category, setCategory] = useState<string>(initialCategory || 'सभी');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (initialCategory) {
      setCategory(initialCategory);
    }
  }, [initialCategory]);

  const categories = useMemo(() => {
    const set = new Set<string>(['सभी']);
    services.forEach((s) => set.add(s.categoryHi));
    return Array.from(set);
  }, [services]);

  const filtered = useMemo(() => {
    return services.filter((s) => {
      const catMatch = category === 'सभी' || s.categoryHi === category;
      const q = query.trim().toLowerCase();
      const qMatch =
        !q ||
        s.nameHi.toLowerCase().includes(q) ||
        s.descriptionHi.toLowerCase().includes(q) ||
        s.categoryHi.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [services, category, query]);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h1 className="text-2xl font-bold text-white">सभी इलेक्ट्रिकल सेवाएं ({services.length})</h1>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">
              विजिटिंग चार्ज ₹199 · सेवा लेने पर अंतिम बिल में समायोजित
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <button
              type="button"
              onClick={onOpenSOS}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-red-500/45 bg-red-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-red-500 whitespace-nowrap shrink-0"
            >
              <PhoneCall className="h-4 w-4" />
              <span>Emergency SOS Electrician</span>
            </button>
            <select
              value={selectedArea}
              onChange={(e) => onChangeArea(e.target.value)}
              className="min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white focus:border-yellow-400 focus:outline-none"
            >
              {JAIPUR_AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
            <div className="flex items-center rounded-xl border border-slate-700 bg-[#091426] px-3 focus-within:border-yellow-400">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="सेवा खोजें (MCB, गीजर, मोटर, सोलर...)"
                className="min-h-[44px] w-full bg-transparent px-2.5 text-xs text-white placeholder-slate-500 focus:outline-none sm:w-56"
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
          {categories.map((cat) => {
            const count =
              cat === 'सभी'
                ? services.length
                : services.filter((s) => s.categoryHi === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[40px] shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  category === cat
                    ? 'bg-yellow-400 text-slate-950'
                    : 'border border-slate-700 bg-[#091426] text-slate-300 hover:text-white'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      <CostCalculator
        services={services}
        selectedArea={selectedArea}
        ownerWhatsappPhone={ownerWhatsappPhone}
        onBookWithEstimate={(srv, notes) => onSelectService(srv, notes)}
      />

      {filtered.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-10 text-center">
          <Wrench className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 text-sm text-slate-300">आपकी खोज के अनुसार कोई सेवा नहीं मिली।</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((srv) => (
            <div
              key={srv.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#0F1F38] p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-800 bg-[#091426]">
                    {renderServiceIcon(srv.iconKey)}
                  </div>
                  <div className="text-right">
                    <div className="font-mono text-lg font-bold text-white">₹{srv.price}</div>
                    <div className="text-[11px] text-yellow-400">₹199 विजिटिंग समायोजित</div>
                  </div>
                </div>
                <div className="mt-3 text-xs text-slate-400">
                  {srv.categoryHi} <span aria-hidden="true">·</span> {srv.durationHi}
                </div>
                <h3 className="mt-1 text-base font-bold text-white">{srv.nameHi}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{srv.descriptionHi}</p>
              </div>
              <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-4">
                <span className="text-[11px] text-slate-400">{srv.warrantyHi}</span>
                <button
                  type="button"
                  onClick={() => onSelectService(srv)}
                  className="min-h-[44px] rounded-xl bg-yellow-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300 whitespace-nowrap"
                >
                  बुक करें
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function GalleryView({media}: {media: WorkMedia[]}) {
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all');

  const items = useMemo(() => {
    if (filter === 'all') {
      return media;
    }
    return media.filter((m) => m.mediaType === filter);
  }, [media, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">कार्य गैलरी (फोटो एवं वीडियो)</h1>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">
            SYS Electrical Work टीम द्वारा जयपुर में किए गए वास्तविक कार्यों की झलक
          </p>
        </div>
        <div className="flex gap-1 rounded-xl bg-[#091426] p-1">
          {(
            [
              {id: 'all', label: 'सभी'},
              {id: 'image', label: 'फोटो'},
              {id: 'video', label: 'वीडियो'},
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`min-h-[40px] rounded-lg px-4 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
                filter === t.id
                  ? 'bg-yellow-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-10 text-center">
          <Video className="mx-auto h-8 w-8 text-slate-500" />
          <p className="mt-3 text-sm text-slate-300">इस श्रेणी में अभी कोई मीडिया उपलब्ध नहीं है।</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article
              key={item.id}
              className="overflow-hidden rounded-2xl border border-slate-800 bg-[#0F1F38]"
            >
              <div className="aspect-[4/3] w-full bg-[#091426]">
                {item.mediaType === 'video' ? (
                  <video
                    src={resolveMediaUrl(item.url)}
                    controls
                    playsInline
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImageWithFallback
                    src={resolveMediaUrl(item.url)}
                    alt={item.titleHi}
                    className="h-full w-full object-cover"
                  />
                )}
              </div>
              <div className="p-4">
                <div className="text-xs text-yellow-400">
                  {item.area} <span aria-hidden="true">·</span> {item.categoryHi}
                </div>
                <h3 className="mt-1 text-base font-bold text-white">{item.titleHi}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                  {item.descriptionHi}
                </p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

interface BookingsViewProps {
  user: SessionUser | null;
  bookings: Booking[];
  complaints: Complaint[];
  services: ServiceItem[];
  ownerWhatsappPhone?: string;
  recentBookingId?: string | null;
  onRequireLogin: () => void;
  onRefreshCustomerData: () => Promise<void>;
  onReviewAdded: (review: Review) => void;
  onOpenPolicies: (section: 'terms' | 'recovery') => void;
}

export function BookingsView({
  user,
  bookings,
  complaints,
  services,
  ownerWhatsappPhone,
  recentBookingId,
  onRequireLogin,
  onRefreshCustomerData,
  onReviewAdded,
  onOpenPolicies,
}: BookingsViewProps) {
  const [subTab, setSubTab] = useState<'history' | 'warranty' | 'review' | 'complaint'>('history');
  const [receiptBooking, setReceiptBooking] = useState<Booking | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyText = async (key: string, text: string) => {
    const ok = await copyShareText(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    }
  };

  // Warranty claim state
  const [claimBookingId, setClaimBookingId] = useState<string | null>(null);
  const [claimIssueHi, setClaimIssueHi] = useState('');
  const [claimBusy, setClaimBusy] = useState(false);
  const [claimMsg, setClaimMsg] = useState<string | null>(null);

  // Review state
  const [revService, setRevService] = useState(services[0]?.nameHi || 'इलेक्ट्रिकल सेवा');
  const [revRating, setRevRating] = useState(5);
  const [revComment, setRevComment] = useState('');
  const [revBusy, setRevBusy] = useState(false);
  const [revMsg, setRevMsg] = useState<string | null>(null);

  // Complaint state
  const [cmpBookingId, setCmpBookingId] = useState('');
  const [cmpSubject, setCmpSubject] = useState('');
  const [cmpDesc, setCmpDesc] = useState('');
  const [cmpBusy, setCmpBusy] = useState(false);
  const [cmpMsg, setCmpMsg] = useState<string | null>(null);

  if (!user || user.role !== 'customer') {
    return (
      <div className="mx-auto max-w-lg rounded-3xl border border-slate-800 bg-[#0F1F38] p-8 text-center">
        <Receipt className="mx-auto h-10 w-10 text-yellow-400" />
        <h2 className="mt-4 text-xl font-bold text-white">बुकिंग इतिहास एवं पेमेंट रिकॉर्ड</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">
          अपनी पुरानी व नई बुकिंग, बिल विवरण, ₹199 विजिटिंग चार्ज एडजस्टमेंट, समीक्षा और शिकायतें
          देखने के लिए कृपया मोबाइल OTP से लॉगिन करें।
        </p>
        <button
          type="button"
          onClick={onRequireLogin}
          className="mt-6 min-h-[48px] rounded-xl bg-yellow-400 px-6 py-3 text-sm font-bold text-slate-950 hover:bg-yellow-300"
        >
          मोबाइल OTP से लॉगिन करें
        </button>
      </div>
    );
  }

  const handlePay = async (bookingId: string, method: 'upi' | 'cash') => {
    setPayingId(bookingId);
    try {
      await api.payBooking(bookingId, method);
      await onRefreshCustomerData();
    } catch {
      // handled silently or alert banner
    } finally {
      setPayingId(null);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRevBusy(true);
    setRevMsg(null);
    try {
      const res = await api.submitReview({
        rating: revRating,
        commentHi: revComment,
        serviceNameHi: revService,
      });
      onReviewAdded(res.review);
      setRevComment('');
      setRevMsg('आपकी समीक्षा सफलतापूर्वक दर्ज हो गई है। धन्यवाद!');
    } catch (err) {
      setRevMsg(err instanceof Error ? err.message : 'समीक्षा दर्ज नहीं हो सकी।');
    } finally {
      setRevBusy(false);
    }
  };

  const handleComplaintSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCmpBusy(true);
    setCmpMsg(null);
    try {
      await api.submitComplaint({
        bookingId: cmpBookingId || undefined,
        subjectHi: cmpSubject,
        descriptionHi: cmpDesc,
      });
      setCmpSubject('');
      setCmpDesc('');
      setCmpMsg('आपकी शिकायत दर्ज कर ली गई है। टीम शीघ्र संपर्क करेगी।');
      await onRefreshCustomerData();
    } catch (err) {
      setCmpMsg(err instanceof Error ? err.message : 'शिकायत दर्ज नहीं हो सकी।');
    } finally {
      setCmpBusy(false);
    }
  };

  const completedBookings = bookings.filter((b) => b.status === 'completed');
  const activeWarrantyCount = completedBookings.filter(
    (b) => getBookingWarrantySummary(b).isActive
  ).length;
  const totalWarrantyClaims = completedBookings.reduce(
    (sum, b) => sum + (b.warrantyClaims?.length || 0),
    0
  );

  const handleWarrantyClaimSubmit = async (e: React.FormEvent, bookingId: string) => {
    e.preventDefault();
    setClaimBusy(true);
    setClaimMsg(null);
    try {
      await api.submitWarrantyClaim(bookingId, claimIssueHi);
      setClaimIssueHi('');
      setClaimBookingId(null);
      setClaimMsg('आपका वारंटी रि-विजिट अनुरोध दर्ज कर लिया गया है। टीम शीघ्र संपर्क करेगी।');
      await onRefreshCustomerData();
    } catch (err) {
      setClaimMsg(err instanceof Error ? err.message : 'वारंटी अनुरोध दर्ज नहीं हो सका।');
    } finally {
      setClaimBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-white sm:text-2xl">
            नमस्ते, {user.name} (+91 {user.phone})
          </h1>
          <p className="mt-1 text-xs text-slate-300">
            आपकी बुकिंग, भुगतान रसीदें, सेवा वारंटी ट्रैकर, समीक्षा एवं शिकायत सहायता केंद्र
          </p>
        </div>

        <div className="flex gap-1 overflow-x-auto rounded-xl bg-[#091426] p-1">
          {(
            [
              {id: 'history', label: 'बुकिंग व पेमेंट'},
              {id: 'warranty', label: `वारंटी ट्रैकर (${activeWarrantyCount})`},
              {id: 'review', label: 'समीक्षा दें'},
              {id: 'complaint', label: 'शिकायतें'},
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`min-h-[40px] shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition whitespace-nowrap ${
                subTab === t.id
                  ? 'bg-yellow-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {subTab === 'history' && (
        <div className="space-y-4">
          {recentBookingId &&
            (() => {
              const latest = bookings.find((b) => b.id === recentBookingId);
              if (!latest) {
                return null;
              }
              const msg = buildBookingWhatsAppText(latest, 'customer');
              return (
                <div className="flex flex-col justify-between gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-950/30 p-4 sm:flex-row sm:items-center">
                  <div className="text-xs text-emerald-100">
                    <div className="font-bold text-emerald-300">
                      बुकिंग {latest.id} सफलतापूर्वक दर्ज हो गई!
                    </div>
                    <p className="mt-0.5 text-emerald-100/85">
                      बुकिंग विवरण व लोकेशन पिन तुरंत WhatsApp पर इलेक्ट्रिशियन या परिवार को भेजें।
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    {ownerWhatsappPhone && (
                      <a
                        href={buildWhatsAppShareUrl(msg, ownerWhatsappPhone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>टीम को WhatsApp भेजें</span>
                      </a>
                    )}
                    <a
                      href={buildWhatsAppShareUrl(msg)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-emerald-400/40 bg-[#091426] px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:border-emerald-300"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>अन्य पर शेयर करें</span>
                    </a>
                  </div>
                </div>
              );
            })()}

          {bookings.length === 0 ? (
            <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-10 text-center">
              <Calendar className="mx-auto h-8 w-8 text-slate-500" />
              <p className="mt-3 text-sm text-slate-300">अभी आपकी कोई बुकिंग नहीं है।</p>
            </div>
          ) : (
            bookings.map((b) => (
              <div
                key={b.id}
                className="rounded-2xl border border-slate-800 bg-[#0F1F38] p-5"
              >
                <div className="flex flex-col justify-between gap-3 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                      <span className="font-mono font-bold text-yellow-400">{b.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{BOOKING_STATUS_LABEL[b.status]}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          b.paymentStatus === 'paid' ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'
                        }
                      >
                        {PAYMENT_STATUS_LABEL[b.paymentStatus]}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-white">{b.serviceNameHi}</h3>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="font-mono text-xl font-bold text-yellow-400">
                      ₹{b.finalPayable}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {b.visitingAdjusted
                        ? '₹199 विजिटिंग चार्ज समायोजित'
                        : 'केवल ₹199 विजिटिंग चार्ज'}
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 text-xs text-slate-300 sm:grid-cols-3">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-yellow-400 shrink-0" />
                    <span className="font-mono">{b.date}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-yellow-400 shrink-0" />
                    <span className="font-mono">{b.timeSlot}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-yellow-400 shrink-0" />
                    <span className="truncate">{b.area}</span>
                  </div>
                </div>

                {(b.locationLabel || (b.locationLat !== undefined && b.locationLng !== undefined)) && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-[#091426] px-3 py-2 text-xs text-slate-300">
                    <span className="truncate">
                      लोकेशन: {b.locationLabel || `${b.locationLat}, ${b.locationLng}`}
                    </span>
                    {b.locationLat !== undefined && b.locationLng !== undefined && (
                      <a
                        href={`https://www.google.com/maps?q=${b.locationLat},${b.locationLng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-semibold text-yellow-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        मैप पर देखें
                      </a>
                    )}
                  </div>
                )}

                {b.status === 'completed' &&
                  (() => {
                    const w = getBookingWarrantySummary(b);
                    return (
                      <div className="mt-4 rounded-xl border border-slate-800 bg-[#091426] p-3.5">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 font-semibold text-white">
                            {w.isActive ? (
                              <ShieldCheck className="h-4 w-4 text-emerald-400" />
                            ) : (
                              <Clock className="h-4 w-4 text-slate-400" />
                            )}
                            <span>
                              {w.isActive
                                ? `रिपेयर गारंटी सक्रिय · शेष ${w.remainingDays} दिन`
                                : 'सेवा वारंटी अवधि समाप्त'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSubTab('warranty')}
                            className="font-semibold text-yellow-400 hover:underline"
                          >
                            वारंटी ट्रैकर देखें →
                          </button>
                        </div>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={`h-full rounded-full transition-all ${
                              w.isActive
                                ? w.remainingDays <= 5
                                  ? 'bg-amber-400'
                                  : 'bg-emerald-400'
                                : 'bg-slate-600'
                            }`}
                            style={{width: `${w.isActive ? w.remainingPercent : 100}%`}}
                          />
                        </div>
                        <div className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-slate-400">
                          <span>अवधि: {w.warrantyDays} दिन</span>
                          <span>समाप्ति: {formatHindiDate(w.expiresIso)}</span>
                        </div>
                      </div>
                    );
                  })()}

                {b.recoveryStage !== 'none' && b.paymentStatus !== 'paid' && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-400/40 bg-amber-950/30 p-3 text-xs text-amber-200">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                    <div>
                      <div className="font-bold">{RECOVERY_STAGE_LABEL[b.recoveryStage]}</div>
                      <p className="mt-0.5 text-amber-100/80">
                        {b.recoveryNotes || 'कृपया बकाया बिल का शीघ्र भुगतान करें।'}
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenPolicies('recovery')}
                        className="mt-1 font-semibold text-yellow-300 underline"
                      >
                        वैधानिक भुगतान नीति देखें
                      </button>
                    </div>
                  </div>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setReceiptBooking(b)}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-[#091426] px-4 py-2 text-xs font-semibold text-slate-200 hover:border-yellow-400/50"
                    >
                      <FileText className="h-4 w-4 text-yellow-400" />
                      <span>बिल / रसीद देखें</span>
                    </button>

                    <a
                      href={buildWhatsAppShareUrl(buildBookingWhatsAppText(b, 'customer'))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-3.5 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/50"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>WhatsApp बुकिंग शेयर</span>
                    </a>

                    {ownerWhatsappPhone && (
                      <a
                        href={buildWhatsAppShareUrl(
                          buildBookingWhatsAppText(b, 'customer'),
                          ownerWhatsappPhone
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-700 bg-[#091426] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-emerald-400/50"
                      >
                        <Share2 className="h-4 w-4 text-emerald-400" />
                        <span>इलेक्ट्रिशियन टीम को भेजें</span>
                      </a>
                    )}
                  </div>

                  {b.status !== 'cancelled' && b.paymentStatus !== 'paid' && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={payingId === b.id}
                        onClick={() => handlePay(b.id, 'upi')}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-yellow-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
                      >
                        <CreditCard className="h-4 w-4" />
                        <span>
                          {payingId === b.id ? 'प्रक्रिया जारी...' : `UPI से भुगतान करें (₹${b.finalPayable})`}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={payingId === b.id}
                        onClick={() => handlePay(b.id, 'cash')}
                        className="min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
                      >
                        नकद चुनें
                      </button>
                    </div>
                  )}

                  {b.paymentStatus === 'paid' && (
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>भुगतान पूर्ण ({b.paymentMethod.toUpperCase()})</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {subTab === 'warranty' && (
        <div className="space-y-5">
          {/* KPI Summary */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-800 bg-[#0F1F38] p-4">
              <div className="text-xs text-slate-400">सक्रिय सेवा वारंटी</div>
              <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">
                {activeWarrantyCount}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0F1F38] p-4">
              <div className="text-xs text-slate-400">पूर्ण हुई सेवाएं</div>
              <div className="mt-1 font-mono text-2xl font-bold text-white">
                {completedBookings.length}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-800 bg-[#0F1F38] p-4">
              <div className="text-xs text-slate-400">रिपेयर गारंटी क्लेम</div>
              <div className="mt-1 font-mono text-2xl font-bold text-yellow-400">
                {totalWarrantyClaims}
              </div>
            </div>
          </div>

          {/* Guarantee Policy Overview */}
          <div className="flex items-start gap-3 rounded-2xl border border-yellow-400/25 bg-[#0F1F38] p-4 text-xs text-slate-300">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-yellow-400" />
            <div>
              <div className="font-bold text-white">
                SYS Electrical Work सर्विस वारंटी एवं रिपेयर गारंटी नीति
              </div>
              <p className="mt-1 leading-relaxed text-slate-300">
                कार्य पूर्ण होने की तिथि से निर्धारित वारंटी अवधि तक किए गए इलेक्ट्रिकल श्रम कार्य में
                कोई समस्या आने पर निःशुल्क पुनः निरीक्षण व रिपेयर विजिट प्रदान की जाती है। अतिरिक्त
                नए पार्ट्स या बाहरी हाई-वोल्टेज नुकसान इसमें शामिल नहीं होते।
              </p>
            </div>
          </div>

          {claimMsg && (
            <div className="rounded-2xl border border-yellow-400/40 bg-yellow-400/10 p-3.5 text-xs text-yellow-200">
              {claimMsg}
            </div>
          )}

          {completedBookings.length === 0 ? (
            <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-10 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-slate-500" />
              <h3 className="mt-3 text-base font-bold text-white">
                अभी कोई पूर्ण (Completed) सेवा रिकॉर्ड नहीं है
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-400">
                जैसे ही आपकी इलेक्ट्रिकल बुकिंग का कार्य पूर्ण होगा, आपकी वारंटी अवधि, समाप्ति तिथि
                और निःशुल्क रिपेयर गारंटी ट्रैकर यहां अपने आप शुरू हो जाएगा।
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {completedBookings.map((b) => {
                const w = getBookingWarrantySummary(b);
                const hasPendingClaim = w.claims.some((c) => c.status === 'requested');
                return (
                  <article
                    key={b.id}
                    className="rounded-2xl border border-slate-800 bg-[#0F1F38] p-5"
                  >
                    <div className="flex flex-col justify-between gap-3 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span className="font-mono font-bold text-yellow-400">{b.id}</span>
                          <span aria-hidden="true">·</span>
                          <span>{b.area}</span>
                        </div>
                        <h3 className="mt-1 text-base font-bold text-white">{b.serviceNameHi}</h3>
                      </div>

                      <div
                        className={`inline-flex items-center gap-2 text-xs font-bold ${
                          w.isActive ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        {w.isActive ? (
                          <ShieldCheck className="h-4 w-4 shrink-0" />
                        ) : (
                          <Clock className="h-4 w-4 shrink-0" />
                        )}
                        <span>
                          {w.isActive ? 'वारंटी सक्रिय (Active)' : 'वारंटी अवधि समाप्त'}
                        </span>
                      </div>
                    </div>

                    {/* Progress & Countdown */}
                    <div className="mt-4 rounded-2xl border border-slate-800 bg-[#091426] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-semibold text-white">
                          {w.isActive
                            ? `शेष गारंटी: ${w.remainingDays} दिन`
                            : `अवधि पूर्ण (${w.warrantyDays} दिन)`}
                        </span>
                        <span className="font-mono text-yellow-400">
                          कुल अवधि: {w.warrantyDays} दिन
                        </span>
                      </div>
                      <div className="mt-2.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all ${
                            w.isActive
                              ? w.remainingDays <= 5
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                              : 'bg-slate-600'
                          }`}
                          style={{width: `${w.isActive ? w.remainingPercent : 100}%`}}
                        />
                      </div>
                      <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
                        <div>
                          <div className="text-[11px] text-slate-400">कार्य पूर्ण / प्रारंभ तिथि</div>
                          <div className="mt-0.5 font-semibold text-white">
                            {formatHindiDate(w.startIso)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">वारंटी समाप्ति तिथि</div>
                          <div className="mt-0.5 font-semibold text-white">
                            {formatHindiDate(w.expiresIso)}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-slate-400">कवरेज विवरण</div>
                          <div className="mt-0.5 font-semibold text-yellow-300">
                            {b.warrantyHi || `${w.warrantyDays} दिन की सर्विस वारंटी`}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Existing Warranty Claims */}
                    {w.claims.length > 0 && (
                      <div className="mt-4 space-y-2.5">
                        <div className="text-xs font-bold text-slate-300">
                          रिपेयर गारंटी अनुरोध रिकॉर्ड ({w.claims.length})
                        </div>
                        {w.claims.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-xl border border-slate-800 bg-[#091426] p-3.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-mono font-bold text-yellow-400">{c.id}</span>
                              <span
                                className={`font-semibold ${
                                  c.status === 'resolved'
                                    ? 'text-emerald-400'
                                    : c.status === 'approved'
                                      ? 'text-yellow-300'
                                      : 'text-amber-300'
                                }`}
                              >
                                {WARRANTY_CLAIM_STATUS_LABEL[c.status]}
                              </span>
                            </div>
                            <p className="mt-1.5 text-slate-200">{c.issueHi}</p>
                            <div className="mt-1 text-[11px] text-slate-400">
                              अनुरोध दिनांक: {formatHindiDate(c.createdAt)}
                            </div>
                            {c.adminNoteHi && (
                              <div className="mt-2 rounded-lg border border-yellow-400/25 bg-[#0F1F38] p-2.5 text-yellow-200">
                                <strong>मालिक अपडेट:</strong> {c.adminNoteHi}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Action Area */}
                    <div className="mt-4 pt-1">
                      {w.isActive ? (
                        hasPendingClaim ? (
                          <div className="flex items-center gap-2 text-xs text-amber-300">
                            <Clock className="h-4 w-4 shrink-0" />
                            <span>
                              आपका वारंटी रि-विजिट अनुरोध सक्रिय है। टीम शीघ्र आपसे संपर्क करेगी।
                            </span>
                          </div>
                        ) : claimBookingId === b.id ? (
                          <form
                            onSubmit={(e) => handleWarrantyClaimSubmit(e, b.id)}
                            className="space-y-3 rounded-2xl border border-yellow-400/30 bg-[#091426] p-4"
                          >
                            <label className="block text-xs font-semibold text-white">
                              कार्य में आई समस्या लिखें (निःशुल्क वारंटी रि-विजिट हेतु) *
                            </label>
                            <textarea
                              rows={2}
                              required
                              minLength={5}
                              value={claimIssueHi}
                              onChange={(e) => setClaimIssueHi(e.target.value)}
                              placeholder="उदा. रिपेयर के बाद MCB फिर से ट्रिप हो रही है या कनेक्शन ढीला है..."
                              className="w-full rounded-xl border border-slate-700 bg-[#0F1F38] p-3 text-xs text-white placeholder-slate-500 focus:border-yellow-400 focus:outline-none"
                            />
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="submit"
                                disabled={claimBusy}
                                className="min-h-[44px] rounded-xl bg-yellow-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
                              >
                                {claimBusy ? 'भेजा जा रहा है...' : 'वारंटी रि-विजिट अनुरोध भेजें'}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setClaimBookingId(null);
                                  setClaimIssueHi('');
                                }}
                                className="min-h-[44px] rounded-xl border border-slate-700 bg-[#0F1F38] px-4 py-2 text-xs font-semibold text-slate-300 hover:text-white"
                              >
                                रद्द करें
                              </button>
                            </div>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setClaimBookingId(b.id);
                              setClaimIssueHi('');
                              setClaimMsg(null);
                            }}
                            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-yellow-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300"
                          >
                            <Wrench className="h-4 w-4" />
                            <span>निःशुल्क वारंटी रि-विजिट का अनुरोध करें</span>
                          </button>
                        )
                      ) : (
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                          <span>
                            इस कार्य की वारंटी अवधि समाप्त हो चुकी है। नई जांच या सहायता के लिए
                            शिकायत दर्ज कर सकते हैं।
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setCmpBookingId(b.id);
                              setSubTab('complaint');
                            }}
                            className="font-semibold text-yellow-400 hover:underline"
                          >
                            सहायता / शिकायत केंद्र पर जाएं →
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'review' && (
        <form
          onSubmit={handleReviewSubmit}
          className="mx-auto max-w-xl space-y-4 rounded-3xl border border-slate-800 bg-[#0F1F38] p-6"
        >
          <h2 className="text-lg font-bold text-white">अपनी सेवा समीक्षा साझा करें</h2>
          {revMsg && (
            <div className="rounded-xl border border-yellow-400/40 bg-yellow-400/10 p-3 text-xs text-yellow-200">
              {revMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-slate-300">सेवा चुनें</label>
            <select
              value={revService}
              onChange={(e) => setRevService(e.target.value)}
              className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-sm text-white focus:border-yellow-400 focus:outline-none"
            >
              {services.map((s) => (
                <option key={s.id} value={s.nameHi}>
                  {s.nameHi}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">स्टार रेटिंग</label>
            <div className="mt-2 flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRevRating(star)}
                  className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-700 bg-[#091426]"
                  aria-label={`${star} स्टार`}
                >
                  <Star
                    className={`h-5 w-5 ${
                      star <= revRating ? 'fill-yellow-400 text-yellow-400' : 'text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300">आपका अनुभव *</label>
            <textarea
              rows={3}
              required
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="काम की गुणवत्ता और कारीगर के व्यवहार के बारे में लिखें..."
              className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#091426] p-3 text-sm text-white placeholder-slate-500 focus:border-yellow-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={revBusy}
            className="w-full min-h-[48px] rounded-xl bg-yellow-400 py-3 text-sm font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
          >
            {revBusy ? 'सबमिट हो रहा है...' : 'समीक्षा सबमिट करें'}
          </button>
        </form>
      )}

      {subTab === 'complaint' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleComplaintSubmit}
            className="space-y-4 rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 lg:col-span-5"
          >
            <div className="flex items-center gap-2 text-base font-bold text-white">
              <MessageSquarePlus className="h-5 w-5 text-yellow-400" />
              <span>शिकायत दर्ज करें</span>
            </div>
            {cmpMsg && (
              <div className="rounded-xl border border-yellow-400/40 bg-yellow-400/10 p-3 text-xs text-yellow-200">
                {cmpMsg}
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-slate-300">
                संबंधित बुकिंग (वैकल्पिक)
              </label>
              <select
                value={cmpBookingId}
                onChange={(e) => setCmpBookingId(e.target.value)}
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-sm text-white focus:border-yellow-400 focus:outline-none"
              >
                <option value="">सामान्य शिकायत</option>
                {bookings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.id} · {b.serviceNameHi}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">शिकायत का विषय *</label>
              <input
                type="text"
                required
                value={cmpSubject}
                onChange={(e) => setCmpSubject(e.target.value)}
                placeholder="उदा. स्विच में स्पार्किंग या देरी से आगमन"
                className="mt-1.5 w-full min-h-[46px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-sm text-white placeholder-slate-500 focus:border-yellow-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300">विस्तृत विवरण *</label>
              <textarea
                rows={3}
                required
                value={cmpDesc}
                onChange={(e) => setCmpDesc(e.target.value)}
                placeholder="कृपया अपनी समस्या विस्तार से लिखें..."
                className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#091426] p-3 text-sm text-white placeholder-slate-500 focus:border-yellow-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={cmpBusy}
              className="w-full min-h-[48px] rounded-xl bg-yellow-400 py-3 text-sm font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
            >
              {cmpBusy ? 'भेजा जा रहा है...' : 'शिकायत दर्ज करें'}
            </button>
          </form>

          <div className="space-y-4 rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 lg:col-span-7">
            <h3 className="text-base font-bold text-white">मेरी शिकायतों की स्थिति</h3>
            {complaints.length === 0 ? (
              <p className="text-xs text-slate-400">आपकी कोई लंबित शिकायत नहीं है।</p>
            ) : (
              complaints.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-slate-800 bg-[#091426] p-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-bold text-yellow-400">{c.id}</span>
                    <span className="font-semibold text-slate-200">
                      {COMPLAINT_STATUS_LABEL[c.status]}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-bold text-white">{c.subjectHi}</div>
                  <p className="mt-1 text-xs text-slate-300">{c.descriptionHi}</p>
                  {c.adminResponseHi && (
                    <div className="mt-3 rounded-xl border border-yellow-400/25 bg-[#0F1F38] p-3 text-xs text-yellow-200">
                      <strong>एडमिन प्रतिक्रिया:</strong> {c.adminResponseHi}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Printable / Viewable Invoice Modal */}
      {receiptBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-700 bg-[#0F1F38] p-6 text-slate-100 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <div className="text-xs font-bold text-yellow-400">SYS Electrical Work</div>
                <h3 className="text-lg font-bold text-white">डिजिटल सेवा बिल रसीद</h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptBooking(null)}
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">बुकिंग आईडी:</span>
                <span className="font-mono font-bold text-white">{receiptBooking.id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">ग्राहक:</span>
                <span className="text-white">{receiptBooking.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">क्षेत्र / पता:</span>
                <span className="max-w-[200px] truncate text-right text-white">
                  {receiptBooking.area}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">सेवा:</span>
                <span className="max-w-[200px] text-right text-white">
                  {receiptBooking.serviceNameHi}
                </span>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-2xl border border-slate-800 bg-[#091426] p-4 text-xs">
              <div className="flex justify-between text-slate-300">
                <span>सेवा शुल्क</span>
                <span className="font-mono">₹{receiptBooking.serviceAmount}</span>
              </div>
              <div className="flex justify-between text-slate-300">
                <span>विजिटिंग शुल्क</span>
                <span className="font-mono">+₹{VISITING_CHARGE}</span>
              </div>
              {receiptBooking.visitingAdjusted && (
                <div className="flex justify-between text-emerald-400">
                  <span>सेवा लेने पर विजिटिंग समायोजन</span>
                  <span className="font-mono">-₹{VISITING_CHARGE}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-800 pt-2 text-sm font-bold text-white">
                <span>अंतिम देय राशि</span>
                <span className="font-mono text-yellow-400">₹{receiptBooking.finalPayable}</span>
              </div>
              <div className="flex justify-between pt-1 text-[11px] text-slate-400">
                <span>भुगतान स्थिति</span>
                <span>{PAYMENT_STATUS_LABEL[receiptBooking.paymentStatus]}</span>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <div className="flex flex-wrap gap-2.5">
                <a
                  href={buildWhatsAppShareUrl(buildInvoiceWhatsAppText(receiptBooking))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>WhatsApp पर बिल शेयर करें</span>
                </a>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyText(
                      `inv-${receiptBooking.id}`,
                      buildInvoiceWhatsAppText(receiptBooking)
                    )
                  }
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#091426] px-3.5 py-2.5 text-xs font-semibold text-slate-200 hover:border-yellow-400/50"
                >
                  {copiedKey === `inv-${receiptBooking.id}` ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-400" />
                      <span>कॉपी हुआ</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4 text-yellow-400" />
                      <span>कॉपी करें</span>
                    </>
                  )}
                </button>
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] py-2.5 text-xs font-semibold text-white hover:border-yellow-400/50"
                >
                  प्रिंट / सेव करें
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptBooking(null)}
                  className="flex-1 min-h-[44px] rounded-xl bg-yellow-400 py-2.5 text-xs font-bold text-slate-950 hover:bg-yellow-300"
                >
                  बंद करें
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
