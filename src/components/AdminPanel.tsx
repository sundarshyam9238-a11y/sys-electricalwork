import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  ImagePlus,
  KeyRound,
  Link2,
  MessageCircle,
  MessageSquare,
  Plus,
  Send,
  Shield,
  Smartphone,
  Star,
  Trash2,
  Upload,
  Users,
  Wrench,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {
  BOOKING_STATUS_LABEL,
  COMPLAINT_STATUS_LABEL,
  formatHindiDate,
  getBookingWarrantySummary,
  JAIPUR_AREAS,
  PAYMENT_STATUS_LABEL,
  RECOVERY_STAGE_LABEL,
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
  ApkInfo,
  Booking,
  BookingStatus,
  Complaint,
  ComplaintStatus,
  CustomerSummary,
  PaymentMethod,
  PaymentStatus,
  RecoveryStage,
  Review,
  ServiceItem,
  WarrantyClaimStatus,
  WorkMedia,
} from '../types';

interface AdminPanelProps {
  ownerName: string;
  ownerPhone: string;
  adminEnvManaged: boolean;
  onBootstrapRefresh: () => Promise<void>;
}

export function AdminPanel({
  ownerName,
  ownerPhone,
  adminEnvManaged,
  onBootstrapRefresh,
}: AdminPanelProps) {
  const [tab, setTab] = useState<
    'bookings' | 'services' | 'media' | 'customers' | 'security'
  >('bookings');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [media, setMedia] = useState<WorkMedia[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);

  // New Service Form
  const [srvName, setSrvName] = useState('');
  const [srvCat, setSrvCat] = useState('पैनल एवं सुरक्षा');
  const [srvPrice, setSrvPrice] = useState('499');
  const [srvDuration, setSrvDuration] = useState('45 मिनट');
  const [srvWarranty, setSrvWarranty] = useState('30 दिन की वारंटी');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvPopular, setSrvPopular] = useState(false);

  // Media Upload Form
  const [medTitle, setMedTitle] = useState('');
  const [medDesc, setMedDesc] = useState('');
  const [medArea, setMedArea] = useState(JAIPUR_AREAS[0]);
  const [medCat, setMedCat] = useState('वायरिंग एवं पैनल');
  const [medDataUrl, setMedDataUrl] = useState('');
  const [medPreviewType, setMedPreviewType] = useState<'image' | 'video' | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Passcode & Mobile Change
  const [currPass, setCurrPass] = useState('');
  const [nextPass, setNextPass] = useState('');
  const [nextPhone, setNextPhone] = useState('');

  // Android APK Direct Download Link & Generator
  const [apkInfo, setApkInfo] = useState<ApkInfo | null>(null);
  const [apkUrlInput, setApkUrlInput] = useState('');
  const [githubRepoInput, setGithubRepoInput] = useState('');
  const [savingApkLink, setSavingApkLink] = useState(false);
  const [uploadingApkFile, setUploadingApkFile] = useState(false);

  // Inline booking edits map
  const [bookingEdits, setBookingEdits] = useState<
    Record<
      string,
      {
        status: BookingStatus;
        serviceAmount: number;
        visitingAdjusted: boolean;
        paymentStatus: PaymentStatus;
        paymentMethod: PaymentMethod;
        recoveryStage: RecoveryStage;
        recoveryNotes: string;
        warrantyDays: number;
      }
    >
  >({});

  // Warranty claim edits map
  const [claimEdits, setClaimEdits] = useState<
    Record<string, {status: WarrantyClaimStatus; adminNoteHi: string}>
  >({});

  // Optional electrician phone numbers per booking for instant WhatsApp dispatch
  const [electricianPhones, setElectricianPhones] = useState<Record<string, string>>({});
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyText = async (key: string, text: string) => {
    const ok = await copyShareText(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    }
  };

  // Complaint responses
  const [cmpEdits, setCmpEdits] = useState<
    Record<string, {status: ComplaintStatus; adminResponseHi: string}>
  >({});

  // Review replies
  const [revReplies, setRevReplies] = useState<Record<string, string>>({});

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, apk] = await Promise.all([api.getAdminDashboard(), api.getApkInfo()]);
      setServices(data.services);
      setBookings(data.bookings);
      setCustomers(data.customers);
      setComplaints(data.complaints);
      setMedia(data.media);
      setReviews(data.reviews);
      setApkInfo(apk);
      setApkUrlInput(apk.externalApkUrl || '');

      const bMap: typeof bookingEdits = {};
      const wMap: typeof claimEdits = {};
      data.bookings.forEach((b) => {
        bMap[b.id] = {
          status: b.status,
          serviceAmount: b.serviceAmount,
          visitingAdjusted: b.visitingAdjusted,
          paymentStatus: b.paymentStatus,
          paymentMethod: b.paymentMethod,
          recoveryStage: b.recoveryStage,
          recoveryNotes: b.recoveryNotes || '',
          warrantyDays: typeof b.warrantyDays === 'number' ? b.warrantyDays : 30,
        };
        (b.warrantyClaims || []).forEach((c) => {
          wMap[c.id] = {
            status: c.status,
            adminNoteHi: c.adminNoteHi || '',
          };
        });
      });
      setBookingEdits(bMap);
      setClaimEdits(wMap);

      const cMap: typeof cmpEdits = {};
      data.complaints.forEach((c) => {
        cMap[c.id] = {
          status: c.status,
          adminResponseHi: c.adminResponseHi || '',
        };
      });
      setCmpEdits(cMap);

      const rMap: Record<string, string> = {};
      data.reviews.forEach((r) => {
        rMap[r.id] = r.adminReplyHi || '';
      });
      setRevReplies(rMap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'एडमिन डेटा लोड नहीं हो सका।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const handleSaveBooking = async (bookingId: string) => {
    const draft = bookingEdits[bookingId];
    if (!draft) {
      return;
    }
    try {
      await api.updateAdminBooking(bookingId, draft);
      await loadDashboard();
      flashNotice(`बुकिंग ${bookingId} अपडेट हो गई।`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'बुकिंग अपडेट विफल रहा।');
    }
  };

  const handleSaveWarrantyClaim = async (bookingId: string, claimId: string) => {
    const draft = claimEdits[claimId];
    if (!draft) {
      return;
    }
    try {
      await api.updateWarrantyClaim(bookingId, claimId, draft);
      await loadDashboard();
      flashNotice(`वारंटी क्लेम ${claimId} अपडेट हो गया।`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'वारंटी क्लेम अपडेट विफल रहा।');
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.createService({
        nameHi: srvName,
        categoryHi: srvCat,
        price: Number(srvPrice),
        durationHi: srvDuration,
        descriptionHi: srvDesc,
        warrantyHi: srvWarranty,
        popular: srvPopular,
      });
      setSrvName('');
      setSrvDesc('');
      await loadDashboard();
      await onBootstrapRefresh();
      flashNotice('नई सेवा सफलतापूर्वक जोड़ी गई।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'सेवा नहीं जोड़ी जा सकी।');
    }
  };

  const handleToggleService = async (srv: ServiceItem, field: 'active' | 'popular') => {
    try {
      await api.updateService(srv.id, {[field]: !srv[field]});
      await loadDashboard();
      await onBootstrapRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'सेवा अपडेट विफल।');
    }
  };

  const handleDeleteService = async (id: string) => {
    try {
      await api.deleteService(id);
      await loadDashboard();
      await onBootstrapRefresh();
      flashNotice('सेवा हटाई गई।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'सेवा हटाई नहीं जा सकी।');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }
    if (file.size > 16 * 1024 * 1024) {
      setError('कृपया 16MB से कम आकार की फोटो या वीडियो चुनें।');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setMedDataUrl(result);
      setMedPreviewType(file.type.startsWith('video/') ? 'video' : 'image');
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadMedia = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!medDataUrl) {
      setError('कृपया अपलोड करने के लिए फोटो या वीडियो फ़ाइल चुनें।');
      return;
    }
    setUploadingMedia(true);
    setError(null);
    try {
      await api.uploadWorkMedia({
        titleHi: medTitle,
        descriptionHi: medDesc,
        area: medArea,
        categoryHi: medCat,
        dataUrl: medDataUrl,
      });
      setMedTitle('');
      setMedDesc('');
      setMedDataUrl('');
      setMedPreviewType(null);
      await loadDashboard();
      await onBootstrapRefresh();
      flashNotice('कार्य फोटो/वीडियो सफलतापूर्वक अपलोड हो गया!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'मीडिया अपलोड विफल रहा।');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleDeleteMedia = async (id: string) => {
    try {
      await api.deleteWorkMedia(id);
      await loadDashboard();
      await onBootstrapRefresh();
      flashNotice('मीडिया आइटम हटाया गया।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'मीडिया हटाया नहीं जा सका।');
    }
  };

  const handleSaveComplaint = async (id: string) => {
    const draft = cmpEdits[id];
    if (!draft) {
      return;
    }
    try {
      await api.updateComplaint(id, draft);
      await loadDashboard();
      flashNotice('शिकायत स्थिति अपडेट हो गई।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'शिकायत अपडेट विफल।');
    }
  };

  const handleReplyReview = async (id: string) => {
    try {
      await api.replyReview(id, revReplies[id] || '');
      await loadDashboard();
      await onBootstrapRefresh();
      flashNotice('समीक्षा पर उत्तर सेव हो गया।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'उत्तर सेव नहीं हो सका।');
    }
  };

  const handlePasscodeChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await api.changeAdminPasscode(currPass, nextPass, nextPhone || undefined);
      setCurrPass('');
      setNextPass('');
      setNextPhone('');
      flashNotice('मालिक मोबाइल नंबर / पासवर्ड सफलतापूर्वक अपडेट हो गया।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'विवरण अपडेट नहीं हो सका।');
    }
  };

  const handleSaveApkLink = async (targetUrl: string) => {
    setSavingApkLink(true);
    setError(null);
    try {
      const res = await api.saveAdminApkLink(targetUrl.trim());
      setApkInfo(res.apkInfo);
      setApkUrlInput(res.apkInfo.externalApkUrl || '');
      await onBootstrapRefresh();
      flashNotice(
        targetUrl.trim()
          ? 'डायरेक्ट Android APK डाउनलोड लिंक सफलतापूर्वक सेव हो गया!'
          : 'बाहरी APK लिंक हटाया गया।'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'APK लिंक सेव नहीं हो सका।');
    } finally {
      setSavingApkLink(false);
    }
  };

  const handleApkFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) {
      return;
    }
    if (!file.name.toLowerCase().endsWith('.apk')) {
      setError('कृपया केवल .apk एक्सटेंशन वाली Android ऐप फ़ाइल चुनें।');
      return;
    }
    if (file.size > 65 * 1024 * 1024) {
      setError('APK फ़ाइल का आकार 65MB से कम होना चाहिए।');
      return;
    }
    setUploadingApkFile(true);
    setError(null);
    try {
      const res = await api.uploadAdminApkFile(file);
      setApkInfo(res.apkInfo);
      await onBootstrapRefresh();
      flashNotice('Android APK फ़ाइल सर्वर पर अपलोड हो गई! अब ग्राहक सीधे डाउनलोड कर सकते हैं।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'APK फ़ाइल अपलोड विफल रही।');
    } finally {
      setUploadingApkFile(false);
    }
  };

  const handleDeleteUploadedApk = async () => {
    setUploadingApkFile(true);
    setError(null);
    try {
      const res = await api.deleteAdminApkFile();
      setApkInfo(res.apkInfo);
      await onBootstrapRefresh();
      flashNotice('सर्वर पर अपलोड की गई APK फ़ाइल हटा दी गई।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'APK फ़ाइल हटाई नहीं जा सकी।');
    } finally {
      setUploadingApkFile(false);
    }
  };

  const totalRevenue = bookings
    .filter((b) => b.paymentStatus === 'paid')
    .reduce((acc, b) => acc + b.finalPayable, 0);
  const pendingDues = bookings
    .filter((b) => b.status !== 'cancelled' && b.paymentStatus !== 'paid')
    .reduce((acc, b) => acc + b.finalPayable, 0);
  const activeJobs = bookings.filter(
    (b) => b.status === 'pending' || b.status === 'confirmed' || b.status === 'in_progress'
  ).length;
  const openWarrantyClaims = bookings.reduce(
    (sum, b) => sum + (b.warrantyClaims || []).filter((c) => c.status === 'requested').length,
    0
  );

  return (
    <div className="space-y-6">
      {/* Owner Header */}
      <div className="rounded-3xl border border-yellow-400/30 bg-[#0F1F38] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-yellow-400">
              <Shield className="h-4 w-4" />
              <span>एकल मालिक एडमिन पैनल (Single Owner Control)</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-white">{ownerName}</h1>
            <p className="mt-1 text-xs text-slate-300">
              बुकिंग, ₹199 विजिटिंग एडजस्टमेंट, बकाया वसूली, ग्राहक, सेवाएं और कार्य फोटो/वीडियो
              प्रबंधन
            </p>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-[#091426] p-4">
            <div className="text-xs text-slate-400">कुल बुकिंग</div>
            <div className="mt-1 font-mono text-2xl font-bold text-white">{bookings.length}</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#091426] p-4">
            <div className="text-xs text-slate-400">सक्रिय कार्य</div>
            <div className="mt-1 font-mono text-2xl font-bold text-yellow-400">{activeJobs}</div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#091426] p-4">
            <div className="text-xs text-slate-400">प्राप्त भुगतान</div>
            <div className="mt-1 font-mono text-2xl font-bold text-emerald-400">
              ₹{totalRevenue}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-[#091426] p-4">
            <div className="text-xs text-slate-400">कुल बकाया राशि</div>
            <div className="mt-1 font-mono text-2xl font-bold text-amber-300">₹{pendingDues}</div>
          </div>
        </div>

        {/* Admin Sub-Nav */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-1">
          {(
            [
              {
                id: 'bookings',
                label:
                  openWarrantyClaims > 0
                    ? `बुकिंग व वारंटी (${openWarrantyClaims} क्लेम)`
                    : 'बुकिंग व पेमेंट',
                icon: CreditCard,
              },
              {id: 'media', label: 'फोटो/वीडियो अपलोड', icon: ImagePlus},
              {id: 'services', label: 'सेवाएं प्रबंधन', icon: Wrench},
              {id: 'customers', label: 'ग्राहक व शिकायतें', icon: Users},
              {id: 'security', label: 'APK व सुरक्षा', icon: Smartphone},
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition whitespace-nowrap ${
                  tab === item.id
                    ? 'bg-yellow-400 text-slate-950'
                    : 'border border-slate-700 bg-[#091426] text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-400/40 bg-red-950/50 px-4 py-3 text-xs text-red-200">
          {error}
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>{notice}</span>
        </div>
      )}

      {loading ? (
        <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-10 text-center text-sm text-slate-300">
          डेटा लोड हो रहा है...
        </div>
      ) : (
        <>
          {/* 1. BOOKINGS & PAYMENTS & RECOVERY */}
          {tab === 'bookings' && (
            <div className="space-y-4">
              {bookings.length === 0 ? (
                <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-10 text-center text-sm text-slate-300">
                  अभी कोई ग्राहक बुकिंग प्राप्त नहीं हुई है।
                </div>
              ) : (
                bookings.map((b) => {
                  const edit = bookingEdits[b.id];
                  if (!edit) {
                    return null;
                  }
                  const previewTotal = edit.visitingAdjusted ? edit.serviceAmount : 199;
                  return (
                    <div
                      key={b.id}
                      className="rounded-2xl border border-slate-800 bg-[#0F1F38] p-5"
                    >
                      <div className="flex flex-col justify-between gap-2 border-b border-slate-800 pb-4 sm:flex-row sm:items-center">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span className="font-mono font-bold text-yellow-400">{b.id}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-white">{b.customerName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono">+91 {b.customerPhone}</span>
                          </div>
                          <h3 className="mt-1 text-base font-bold text-white">{b.serviceNameHi}</h3>
                          <p className="mt-0.5 text-xs text-slate-300">
                            {b.area} — {b.address} {b.landmark ? `(${b.landmark})` : ''} ·{' '}
                            <span className="font-mono">
                              {b.date} · {b.timeSlot}
                            </span>
                          </p>
                          {(b.locationLabel ||
                            (b.locationLat !== undefined && b.locationLng !== undefined)) && (
                            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-yellow-300">
                              <span>
                                पिन लोकेशन: {b.locationLabel || `${b.locationLat}, ${b.locationLng}`}
                              </span>
                              {b.locationLat !== undefined && b.locationLng !== undefined && (
                                <a
                                  href={`https://www.google.com/maps?q=${b.locationLat},${b.locationLng}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="font-semibold underline hover:text-yellow-200"
                                >
                                  गूगल मैप्स खोलें
                                </a>
                              )}
                            </div>
                          )}
                        </div>
                        <div className="text-left sm:text-right">
                          <div className="font-mono text-xl font-bold text-yellow-400">
                            ₹{previewTotal}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {edit.visitingAdjusted
                              ? '₹199 विजिटिंग समायोजित'
                              : 'केवल ₹199 विजिटिंग देय'}
                          </div>
                        </div>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <label className="block text-[11px] text-slate-400">बुकिंग स्थिति</label>
                          <select
                            value={edit.status}
                            onChange={(e) =>
                              setBookingEdits((prev) => ({
                                ...prev,
                                [b.id]: {...edit, status: e.target.value as BookingStatus},
                              }))
                            }
                            className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                          >
                            {(Object.keys(BOOKING_STATUS_LABEL) as BookingStatus[]).map((st) => (
                              <option key={st} value={st}>
                                {BOOKING_STATUS_LABEL[st]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400">
                            अंतिम सेवा शुल्क (₹)
                          </label>
                          <input
                            type="number"
                            min={0}
                            value={edit.serviceAmount}
                            onChange={(e) =>
                              setBookingEdits((prev) => ({
                                ...prev,
                                [b.id]: {
                                  ...edit,
                                  serviceAmount: Math.max(0, Number(e.target.value) || 0),
                                },
                              }))
                            }
                            className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#091426] px-3 font-mono text-xs text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400">
                            ₹199 विजिटिंग नीति
                          </label>
                          <select
                            value={edit.visitingAdjusted ? 'yes' : 'no'}
                            onChange={(e) =>
                              setBookingEdits((prev) => ({
                                ...prev,
                                [b.id]: {...edit, visitingAdjusted: e.target.value === 'yes'},
                              }))
                            }
                            className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                          >
                            <option value="yes">सेवा ली गई (₹199 समायोजित)</option>
                            <option value="no">केवल विजिट (₹199 देय)</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400">भुगतान स्थिति</label>
                          <select
                            value={edit.paymentStatus}
                            onChange={(e) =>
                              setBookingEdits((prev) => ({
                                ...prev,
                                [b.id]: {...edit, paymentStatus: e.target.value as PaymentStatus},
                              }))
                            }
                            className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                          >
                            {(Object.keys(PAYMENT_STATUS_LABEL) as PaymentStatus[]).map((ps) => (
                              <option key={ps} value={ps}>
                                {PAYMENT_STATUS_LABEL[ps]}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <label className="block text-[11px] text-slate-400">भुगतान माध्यम</label>
                          <select
                            value={edit.paymentMethod}
                            onChange={(e) =>
                              setBookingEdits((prev) => ({
                                ...prev,
                                [b.id]: {...edit, paymentMethod: e.target.value as PaymentMethod},
                              }))
                            }
                            className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                          >
                            <option value="pending">लंबित</option>
                            <option value="upi">UPI</option>
                            <option value="cash">नकद (Cash)</option>
                            <option value="card">कार्ड</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400">
                            वारंटी अवधि (दिन)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={365}
                            value={edit.warrantyDays}
                            onChange={(e) =>
                              setBookingEdits((prev) => ({
                                ...prev,
                                [b.id]: {
                                  ...edit,
                                  warrantyDays: Math.min(
                                    365,
                                    Math.max(0, Number(e.target.value) || 0)
                                  ),
                                },
                              }))
                            }
                            className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#091426] px-3 font-mono text-xs text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400">
                            बकाया वसूली चरण (वैधानिक)
                          </label>
                          <select
                            value={edit.recoveryStage}
                            onChange={(e) =>
                              setBookingEdits((prev) => ({
                                ...prev,
                                [b.id]: {...edit, recoveryStage: e.target.value as RecoveryStage},
                              }))
                            }
                            className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                          >
                            {(Object.keys(RECOVERY_STAGE_LABEL) as RecoveryStage[]).map((rs) => (
                              <option key={rs} value={rs}>
                                {RECOVERY_STAGE_LABEL[rs]}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] text-slate-400">
                            वसूली / एडमिन टिप्पणी
                          </label>
                          <input
                            type="text"
                            value={edit.recoveryNotes}
                            onChange={(e) =>
                              setBookingEdits((prev) => ({
                                ...prev,
                                [b.id]: {...edit, recoveryNotes: e.target.value},
                              }))
                            }
                            placeholder="उदा. ग्राहक को बिल रिमाइंडर भेजा गया"
                            className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                          />
                        </div>
                      </div>

                      <div className="mt-4 rounded-2xl border border-slate-800 bg-[#091426] p-3.5">
                        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="tel"
                              inputMode="numeric"
                              maxLength={10}
                              value={electricianPhones[b.id] || ''}
                              onChange={(e) =>
                                setElectricianPhones((prev) => ({
                                  ...prev,
                                  [b.id]: e.target.value.replace(/\D/g, ''),
                                }))
                              }
                              placeholder="इलेक्ट्रीशियन नंबर (10 अंक, वैकल्पिक)"
                              className="min-h-[42px] w-full rounded-xl border border-slate-700 bg-[#0F1F38] px-3 font-mono text-xs text-white placeholder-slate-500 sm:w-56"
                            />
                            {(() => {
                              const liveBooking: Booking = {
                                ...b,
                                status: edit.status,
                                serviceAmount: edit.serviceAmount,
                                visitingAdjusted: edit.visitingAdjusted,
                                finalPayable: previewTotal,
                                paymentStatus: edit.paymentStatus,
                                paymentMethod: edit.paymentMethod,
                                recoveryStage: edit.recoveryStage,
                                recoveryNotes: edit.recoveryNotes,
                                warrantyDays: edit.warrantyDays,
                              };
                              const jobText = buildBookingWhatsAppText(liveBooking, 'electrician');
                              const invoiceText = buildInvoiceWhatsAppText(liveBooking);
                              return (
                                <>
                                  <a
                                    href={buildWhatsAppShareUrl(jobText, electricianPhones[b.id])}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-yellow-400/40 bg-yellow-400/15 px-3.5 py-2 text-xs font-bold text-yellow-300 hover:bg-yellow-400/25"
                                  >
                                    <Send className="h-3.5 w-3.5" />
                                    <span>इलेक्ट्रीशियन को काम भेजें</span>
                                  </a>
                                  <a
                                    href={buildWhatsAppShareUrl(invoiceText, b.customerPhone)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5" />
                                    <span>ग्राहक को WhatsApp बिल भेजें</span>
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(`job-${b.id}`, jobText)}
                                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0F1F38] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
                                  >
                                    {copiedKey === `job-${b.id}` ? (
                                      <>
                                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                                        <span>ड्यूटी कॉपी हुई</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5 text-yellow-400" />
                                        <span>ड्यूटी कॉपी</span>
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyText(`inv-${b.id}`, invoiceText)}
                                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0F1F38] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-slate-500"
                                  >
                                    {copiedKey === `inv-${b.id}` ? (
                                      <>
                                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                                        <span>बिल कॉपी हुआ</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="h-3.5 w-3.5 text-emerald-400" />
                                        <span>बिल कॉपी</span>
                                      </>
                                    )}
                                  </button>
                                </>
                              );
                            })()}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleSaveBooking(b.id)}
                            className="min-h-[44px] shrink-0 rounded-xl bg-yellow-400 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-yellow-300"
                          >
                            बदलाव सेव करें
                          </button>
                        </div>
                      </div>

                      {(b.status === 'completed' || (b.warrantyClaims && b.warrantyClaims.length > 0)) &&
                        (() => {
                          const w = getBookingWarrantySummary(b);
                          return (
                            <div className="mt-4 rounded-2xl border border-slate-800 bg-[#091426] p-4">
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-yellow-400">
                                  सेवा वारंटी व रिपेयर गारंटी स्थिति
                                </span>
                                <span
                                  className={
                                    w.isActive
                                      ? 'font-semibold text-emerald-400'
                                      : 'font-semibold text-slate-400'
                                  }
                                >
                                  {w.isActive
                                    ? `सक्रिय · शेष ${w.remainingDays} दिन (समाप्ति: ${formatHindiDate(w.expiresIso)})`
                                    : `समाप्त / निष्क्रिय (${w.warrantyDays} दिन)`}
                                </span>
                              </div>

                              {w.claims.length > 0 && (
                                <div className="mt-3 space-y-3 border-t border-slate-800 pt-3">
                                  {w.claims.map((c) => {
                                    const cEdit = claimEdits[c.id] || {
                                      status: c.status,
                                      adminNoteHi: c.adminNoteHi || '',
                                    };
                                    return (
                                      <div
                                        key={c.id}
                                        className="rounded-xl border border-slate-800 bg-[#0F1F38] p-3 text-xs"
                                      >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                          <span className="font-mono font-bold text-yellow-400">
                                            {c.id}
                                          </span>
                                          <span className="text-[11px] text-slate-400">
                                            अनुरोध: {formatHindiDate(c.createdAt)}
                                          </span>
                                        </div>
                                        <p className="mt-1 text-slate-200">{c.issueHi}</p>
                                        <div className="mt-2.5 grid gap-2 sm:grid-cols-3">
                                          <select
                                            value={cEdit.status}
                                            onChange={(e) =>
                                              setClaimEdits((prev) => ({
                                                ...prev,
                                                [c.id]: {
                                                  ...cEdit,
                                                  status: e.target.value as WarrantyClaimStatus,
                                                },
                                              }))
                                            }
                                            className="min-h-[40px] rounded-xl border border-slate-700 bg-[#091426] px-2.5 text-xs text-white"
                                          >
                                            {(
                                              Object.keys(
                                                WARRANTY_CLAIM_STATUS_LABEL
                                              ) as WarrantyClaimStatus[]
                                            ).map((st) => (
                                              <option key={st} value={st}>
                                                {WARRANTY_CLAIM_STATUS_LABEL[st]}
                                              </option>
                                            ))}
                                          </select>
                                          <input
                                            type="text"
                                            value={cEdit.adminNoteHi}
                                            onChange={(e) =>
                                              setClaimEdits((prev) => ({
                                                ...prev,
                                                [c.id]: {...cEdit, adminNoteHi: e.target.value},
                                              }))
                                            }
                                            placeholder="टेक्नीशियन विजिट / समाधान टिप्पणी..."
                                            className="min-h-[40px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white sm:col-span-2"
                                          />
                                        </div>
                                        <div className="mt-2 flex justify-end">
                                          <button
                                            type="button"
                                            onClick={() => handleSaveWarrantyClaim(b.id, c.id)}
                                            className="min-h-[38px] rounded-xl bg-yellow-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-yellow-300"
                                          >
                                            क्लेम अपडेट करें
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })()}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 2. WORK PHOTO & VIDEO UPLOAD */}
          {tab === 'media' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleUploadMedia}
                className="space-y-4 rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 lg:col-span-5"
              >
                <div className="flex items-center gap-2 text-base font-bold text-white">
                  <Upload className="h-5 w-5 text-yellow-400" />
                  <span>नया कार्य फोटो या वीडियो अपलोड करें</span>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    फोटो / वीडियो फ़ाइल चुनें *
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime"
                    onChange={handleFileChange}
                    className="mt-1.5 block w-full cursor-pointer rounded-xl border border-dashed border-slate-600 bg-[#091426] p-3 text-xs text-slate-300 file:mr-3 file:rounded-lg file:border-0 file:bg-yellow-400 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-slate-950"
                  />
                </div>

                {medDataUrl && (
                  <div className="overflow-hidden rounded-xl border border-slate-700 bg-[#091426]">
                    {medPreviewType === 'video' ? (
                      <video src={medDataUrl} controls className="max-h-48 w-full object-cover" />
                    ) : (
                      <img src={medDataUrl} alt="प्रीव्यू" className="max-h-48 w-full object-cover" />
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-slate-300">कार्य का शीर्षक *</label>
                  <input
                    type="text"
                    required
                    value={medTitle}
                    onChange={(e) => setMedTitle(e.target.value)}
                    placeholder="उदा. वैशाली नगर में नया MCB पैनल इंस्टॉलेशन"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300">जयपुर क्षेत्र</label>
                    <select
                      value={medArea}
                      onChange={(e) => setMedArea(e.target.value)}
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-2.5 text-xs text-white"
                    >
                      {JAIPUR_AREAS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300">श्रेणी</label>
                    <input
                      type="text"
                      value={medCat}
                      onChange={(e) => setMedCat(e.target.value)}
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300">विवरण</label>
                  <textarea
                    rows={2}
                    value={medDesc}
                    onChange={(e) => setMedDesc(e.target.value)}
                    placeholder="किए गए काम का संक्षिप्त विवरण..."
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#091426] p-3 text-xs text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={uploadingMedia}
                  className="w-full min-h-[48px] rounded-xl bg-yellow-400 py-3 text-sm font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
                >
                  {uploadingMedia ? 'अपलोड हो रहा है...' : 'गैलरी में प्रकाशित करें'}
                </button>
              </form>

              <div className="space-y-4 rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 lg:col-span-7">
                <h3 className="text-base font-bold text-white">
                  अपलोड किए गए कार्य ({media.length})
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {media.map((m) => (
                    <div
                      key={m.id}
                      className="overflow-hidden rounded-2xl border border-slate-800 bg-[#091426]"
                    >
                      <div className="aspect-[4/3] w-full bg-slate-950">
                        {m.mediaType === 'video' ? (
                          <video
                            src={resolveMediaUrl(m.url)}
                            controls
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <img
                            src={resolveMediaUrl(m.url)}
                            alt={m.titleHi}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="flex items-start justify-between gap-2 p-3">
                        <div>
                          <div className="text-[11px] text-yellow-400">{m.area}</div>
                          <div className="text-xs font-bold text-white">{m.titleHi}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteMedia(m.id)}
                          className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-red-400 hover:bg-red-950/60"
                          aria-label="हटाएं"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. SERVICES MANAGEMENT */}
          {tab === 'services' && (
            <div className="grid gap-6 lg:grid-cols-12">
              <form
                onSubmit={handleCreateService}
                className="space-y-4 rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 lg:col-span-5"
              >
                <div className="flex items-center gap-2 text-base font-bold text-white">
                  <Plus className="h-5 w-5 text-yellow-400" />
                  <span>नई इलेक्ट्रिकल सेवा जोड़ें</span>
                </div>
                <div>
                  <label className="block text-xs text-slate-300">सेवा का नाम (हिंदी) *</label>
                  <input
                    type="text"
                    required
                    value={srvName}
                    onChange={(e) => setSrvName(e.target.value)}
                    placeholder="उदा. सबमर्सिबल मोटर स्टार्टर रिपेयर"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300">श्रेणी</label>
                    <input
                      type="text"
                      value={srvCat}
                      onChange={(e) => setSrvCat(e.target.value)}
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300">कीमत (₹) *</label>
                    <input
                      type="number"
                      min={99}
                      required
                      value={srvPrice}
                      onChange={(e) => setSrvPrice(e.target.value)}
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3 font-mono text-xs text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-300">समय</label>
                    <input
                      type="text"
                      value={srvDuration}
                      onChange={(e) => setSrvDuration(e.target.value)}
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-300">वारंटी</label>
                    <input
                      type="text"
                      value={srvWarranty}
                      onChange={(e) => setSrvWarranty(e.target.value)}
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3 text-xs text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-slate-300">विवरण</label>
                  <textarea
                    rows={2}
                    value={srvDesc}
                    onChange={(e) => setSrvDesc(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#091426] p-3 text-xs text-white"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={srvPopular}
                    onChange={(e) => setSrvPopular(e.target.checked)}
                    className="h-4 w-4 accent-yellow-400"
                  />
                  <span>प्रमुख (Popular) सेवाओं में दिखाएं</span>
                </label>
                <button
                  type="submit"
                  className="w-full min-h-[48px] rounded-xl bg-yellow-400 py-3 text-sm font-bold text-slate-950 hover:bg-yellow-300"
                >
                  सेवा जोड़ें
                </button>
              </form>

              <div className="space-y-3 rounded-3xl border border-slate-800 bg-[#0F1F38] p-6 lg:col-span-7">
                <h3 className="text-base font-bold text-white">सभी सेवाएं ({services.length})</h3>
                {services.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-[#091426] p-4 sm:flex-row sm:items-center"
                  >
                    <div>
                      <div className="text-xs text-slate-400">
                        {s.categoryHi} <span aria-hidden="true">·</span>{' '}
                        <span className="font-mono font-bold text-yellow-400">₹{s.price}</span>
                      </div>
                      <div className="text-sm font-bold text-white">{s.nameHi}</div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleService(s, 'active')}
                        className={`min-h-[38px] rounded-lg px-3 py-1 text-xs font-semibold ${
                          s.active
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {s.active ? 'सक्रिय' : 'निष्क्रिय'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleService(s, 'popular')}
                        className={`min-h-[38px] rounded-lg px-3 py-1 text-xs font-semibold ${
                          s.popular
                            ? 'bg-yellow-400/20 text-yellow-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {s.popular ? 'प्रमुख' : 'सामान्य'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteService(s.id)}
                        className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg text-red-400 hover:bg-red-950/50"
                        aria-label="सेवा हटाएं"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. CUSTOMERS, COMPLAINTS & REVIEWS */}
          {tab === 'customers' && (
            <div className="space-y-6">
              {/* Customers Table */}
              <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-6">
                <h3 className="text-base font-bold text-white">
                  पंजीकृत ग्राहक ({customers.length})
                </h3>
                {customers.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-400">अभी कोई ग्राहक पंजीकृत नहीं हुआ है।</p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-800 text-slate-400">
                        <tr>
                          <th className="py-2 pr-4">नाम</th>
                          <th className="py-2 pr-4">मोबाइल</th>
                          <th className="py-2 pr-4">क्षेत्र</th>
                          <th className="py-2 pr-4">बुकिंग</th>
                          <th className="py-2 pr-4">कुल भुगतान</th>
                          <th className="py-2">बकाया</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/80 text-slate-200">
                        {customers.map((c) => (
                          <tr key={c.id}>
                            <td className="py-3 pr-4 font-semibold text-white">{c.name}</td>
                            <td className="py-3 pr-4 font-mono">+91 {c.phone}</td>
                            <td className="py-3 pr-4">{c.defaultArea}</td>
                            <td className="py-3 pr-4 font-mono">{c.bookingCount}</td>
                            <td className="py-3 pr-4 font-mono text-emerald-400">
                              ₹{c.totalSpent}
                            </td>
                            <td className="py-3 font-mono text-amber-300">₹{c.pendingDue}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Complaints */}
              <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-6">
                <div className="flex items-center gap-2 text-base font-bold text-white">
                  <MessageSquare className="h-5 w-5 text-yellow-400" />
                  <span>ग्राहक शिकायतें ({complaints.length})</span>
                </div>
                {complaints.length === 0 ? (
                  <p className="mt-3 text-xs text-slate-400">कोई शिकायत नहीं है।</p>
                ) : (
                  <div className="mt-4 space-y-4">
                    {complaints.map((c) => {
                      const edit = cmpEdits[c.id];
                      if (!edit) {
                        return null;
                      }
                      return (
                        <div
                          key={c.id}
                          className="rounded-2xl border border-slate-800 bg-[#091426] p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                            <span>
                              <strong className="font-mono text-yellow-400">{c.id}</strong> ·{' '}
                              {c.customerName} (+91 {c.customerPhone})
                            </span>
                            {c.bookingId && <span className="font-mono">बुकिंग: {c.bookingId}</span>}
                          </div>
                          <div className="mt-1 text-sm font-bold text-white">{c.subjectHi}</div>
                          <p className="mt-1 text-xs text-slate-300">{c.descriptionHi}</p>
                          <div className="mt-3 grid gap-3 sm:grid-cols-3">
                            <select
                              value={edit.status}
                              onChange={(e) =>
                                setCmpEdits((prev) => ({
                                  ...prev,
                                  [c.id]: {...edit, status: e.target.value as ComplaintStatus},
                                }))
                              }
                              className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0F1F38] px-3 text-xs text-white"
                            >
                              {(Object.keys(COMPLAINT_STATUS_LABEL) as ComplaintStatus[]).map(
                                (st) => (
                                  <option key={st} value={st}>
                                    {COMPLAINT_STATUS_LABEL[st]}
                                  </option>
                                )
                              )}
                            </select>
                            <input
                              type="text"
                              value={edit.adminResponseHi}
                              onChange={(e) =>
                                setCmpEdits((prev) => ({
                                  ...prev,
                                  [c.id]: {...edit, adminResponseHi: e.target.value},
                                }))
                              }
                              placeholder="ग्राहक के लिए समाधान संदेश लिखें..."
                              className="min-h-[42px] rounded-xl border border-slate-700 bg-[#0F1F38] px-3 text-xs text-white sm:col-span-2"
                            />
                          </div>
                          <div className="mt-3 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleSaveComplaint(c.id)}
                              className="min-h-[40px] rounded-xl bg-yellow-400 px-4 py-1.5 text-xs font-bold text-slate-950"
                            >
                              अपडेट करें
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Reviews */}
              <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-6">
                <div className="flex items-center gap-2 text-base font-bold text-white">
                  <Star className="h-5 w-5 text-yellow-400" />
                  <span>ग्राहक समीक्षाएं ({reviews.length})</span>
                </div>
                <div className="mt-4 space-y-3">
                  {reviews.map((r) => (
                    <div
                      key={r.id}
                      className="rounded-2xl border border-slate-800 bg-[#091426] p-4"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-white">
                          {r.customerName} · {r.serviceNameHi}
                        </span>
                        <span className="font-mono text-yellow-400">★ {r.rating}.0</span>
                      </div>
                      <p className="mt-1.5 text-xs text-slate-300">{r.commentHi}</p>
                      <div className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={revReplies[r.id] || ''}
                          onChange={(e) =>
                            setRevReplies((prev) => ({...prev, [r.id]: e.target.value}))
                          }
                          placeholder="मालिक का धन्यवाद उत्तर लिखें..."
                          className="flex-1 min-h-[40px] rounded-xl border border-slate-700 bg-[#0F1F38] px-3 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={() => handleReplyReview(r.id)}
                          className="min-h-[40px] rounded-xl bg-yellow-400 px-4 text-xs font-bold text-slate-950"
                        >
                          उत्तर सेव करें
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 5. ANDROID APK & OWNER SECURITY */}
          {tab === 'security' && (
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-6">
                <div className="flex items-center gap-2 text-base font-bold text-white">
                  <KeyRound className="h-5 w-5 text-yellow-400" />
                  <span>मालिक मोबाइल नंबर एवं पासवर्ड सुरक्षा</span>
                </div>
                {ownerPhone && (
                  <p className="mt-2 text-xs text-slate-300">
                    पंजीकृत मालिक मोबाइल:{' '}
                    <span className="font-mono font-bold text-yellow-400">+91 {ownerPhone}</span>
                  </p>
                )}
                {adminEnvManaged ? (
                  <p className="mt-3 text-xs leading-relaxed text-slate-300">
                    आपका एडमिन पासवर्ड वर्तमान में सर्वर एनवायरनमेंट (<code>ADMIN_PASSCODE</code>)
                    द्वारा सुरक्षित है। बदलने के लिए Settings → Secrets से अपडेट करें।
                  </p>
                ) : (
                  <form onSubmit={handlePasscodeChange} className="mt-4 space-y-3">
                    <input
                      type="password"
                      required
                      value={currPass}
                      onChange={(e) => setCurrPass(e.target.value)}
                      placeholder="वर्तमान पासवर्ड *"
                      className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-xs text-white"
                    />
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      value={nextPhone}
                      onChange={(e) => setNextPhone(e.target.value.replace(/\D/g, ''))}
                      placeholder="नया 10 अंकों का मोबाइल नंबर (वैकल्पिक)"
                      className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 font-mono text-xs text-white"
                    />
                    <input
                      type="password"
                      minLength={6}
                      value={nextPass}
                      onChange={(e) => setNextPass(e.target.value)}
                      placeholder="नया पासवर्ड (कम से कम 6 अक्षर/अंक, वैकल्पिक)"
                      className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-xs text-white"
                    />
                    <button
                      type="submit"
                      disabled={!currPass || (!nextPass && nextPhone.length !== 10)}
                      className="min-h-[44px] rounded-xl bg-yellow-400 px-5 text-xs font-bold text-slate-950 disabled:opacity-50"
                    >
                      मोबाइल / पासवर्ड अपडेट करें
                    </button>
                  </form>
                )}
              </div>

              <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-base font-bold text-white">
                    <Smartphone className="h-5 w-5 text-yellow-400" />
                    <span>Android APK डायरेक्ट लिंक जनरेटर एवं डाउनलोड</span>
                  </div>
                  <span
                    className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                      apkInfo?.apkAvailable
                        ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-500/40'
                        : 'bg-amber-950/60 text-amber-300 border border-amber-500/40'
                    }`}
                  >
                    {apkInfo?.apkAvailable
                      ? apkInfo.apkSource === 'local'
                        ? 'सर्वर APK फ़ाइल तैयार है'
                        : 'डायरेक्ट APK लिंक सक्रिय है'
                      : 'APK अभी लिंक नहीं है'}
                  </span>
                </div>

                {(() => {
                  const appOrigin =
                    typeof window !== 'undefined' && window.location?.origin
                      ? window.location.origin
                      : 'https://ais-pre-d73svxztfwy3used37jv27-815592601680.asia-southeast1.run.app';
                  const directServerDownloadUrl = `${appOrigin}/api/apk/download`;
                  const cleanedRepo = githubRepoInput
                    .trim()
                    .replace(/^https?:\/\/github\.com\//i, '')
                    .replace(/\.git$/i, '')
                    .replace(/^\/+|\/+$/g, '');
                  const isValidRepo = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(cleanedRepo);
                  const generatedActionsUrl = isValidRepo
                    ? `https://github.com/${cleanedRepo}/actions/workflows/build-apk.yml`
                    : '';
                  const generatedReleaseApkUrl = isValidRepo
                    ? `https://github.com/${cleanedRepo}/releases/latest/download/SYS-Electrical-Work.apk`
                    : '';
                  const whatsappApkMsg = [
                    '⚡ *SYS Electrical Work — जयपुर Android ऐप*',
                    '',
                    'हमारे ऑफिशियल Android ऐप (.APK) को सीधे नीचे दिए गए लिंक से डाउनलोड और इंस्टॉल करें:',
                    directServerDownloadUrl,
                    '',
                    '✅ केवल ₹199 विजिटिंग चार्ज (सेवा लेने पर बिल में एडजस्ट)',
                    '✅ वायरिंग, MCB, AC पॉइंट, इनवर्टर व सभी इलेक्ट्रिकल कार्य',
                  ].join('\n');

                  return (
                    <div className="mt-4 space-y-4">
                      {/* Live Shareable App Download Box */}
                      <div className="rounded-2xl border border-slate-800 bg-[#091426] p-4">
                        <div className="text-xs font-bold text-yellow-400">
                          1. ग्राहक के लिए ऐप का डायरेक्ट डाउनलोड लिंक
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <code className="flex-1 min-w-[200px] overflow-x-auto rounded-xl border border-slate-800 bg-[#0F1F38] px-3 py-2 font-mono text-[11px] text-slate-200">
                            {directServerDownloadUrl}
                          </code>
                          <button
                            type="button"
                            onClick={() => handleCopyText('apk-direct', directServerDownloadUrl)}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0F1F38] px-3.5 text-xs font-semibold text-white hover:border-yellow-400/60"
                          >
                            {copiedKey === 'apk-direct' ? (
                              <>
                                <Check className="h-4 w-4 text-emerald-400" />
                                <span>कॉपी हुआ</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-4 w-4 text-yellow-400" />
                                <span>लिंक कॉपी करें</span>
                              </>
                            )}
                          </button>
                        </div>

                        {apkInfo?.apkAvailable ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            <a
                              href="/api/apk/download"
                              download="SYS-Electrical-Work.apk"
                              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-emerald-400"
                            >
                              <Download className="h-4 w-4" />
                              <span>SYS-Electrical-Work.apk डाउनलोड करें</span>
                            </a>
                            <a
                              href={buildWhatsAppShareUrl(whatsappApkMsg)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-2 text-xs font-semibold text-emerald-300 transition hover:bg-emerald-900/50"
                            >
                              <MessageCircle className="h-4 w-4" />
                              <span>WhatsApp पर भेजें</span>
                            </a>
                          </div>
                        ) : (
                          <p className="mt-2 text-[11px] text-amber-300/90">
                            नोट: इस क्लाउड प्रीव्यू में Java/Android SDK नहीं है। नीचे चरण 2 से GitHub
                            द्वारा 1-क्लिक में APK बनाएं और लिंक यहाँ सेव करें।
                          </p>
                        )}
                      </div>

                      {/* GitHub Repo Direct Release Link Generator */}
                      <div className="rounded-2xl border border-slate-800 bg-[#091426] p-4 space-y-3">
                        <div className="text-xs font-bold text-white">
                          2. GitHub से डायरेक्ट APK लिंक जनरेट करें (बिना Android Studio के)
                        </div>
                        <p className="text-[11px] leading-relaxed text-slate-400">
                          प्रोजेक्ट में ऑटो-बिल्ड वर्कफ़्लो (<code>.github/workflows/build-apk.yml</code>)
                          पहले से मौजूद है जो <code>SYS-Electrical-Work.apk</code> को सीधे GitHub
                          Release पर पब्लिश करता है। अपना GitHub <code>username/repo</code> लिखें:
                        </p>
                        <input
                          type="text"
                          value={githubRepoInput}
                          onChange={(e) => setGithubRepoInput(e.target.value)}
                          placeholder="जैसे: yourname/sys-electrical-work"
                          className="w-full min-h-[44px] rounded-xl border border-slate-700 bg-[#0F1F38] px-3.5 font-mono text-xs text-white"
                        />

                        {isValidRepo && (
                          <div className="space-y-2.5 rounded-xl border border-yellow-400/25 bg-[#0F1F38] p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-yellow-300">
                                जनरेटेड डायरेक्ट APK डाउनलोड लिंक:
                              </span>
                              <a
                                href={generatedActionsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300 hover:underline"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                <span>GitHub Actions चलाएं</span>
                              </a>
                            </div>
                            <code className="block overflow-x-auto rounded-lg bg-[#091426] px-2.5 py-2 font-mono text-[11px] text-emerald-300">
                              {generatedReleaseApkUrl}
                            </code>
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                disabled={savingApkLink}
                                onClick={() => void handleSaveApkLink(generatedReleaseApkUrl)}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-yellow-400 px-4 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
                              >
                                <Link2 className="h-4 w-4" />
                                <span>इस लिंक को ऐप में सक्रिय करें</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopyText('gh-apk', generatedReleaseApkUrl)}
                                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#091426] px-3.5 text-xs font-semibold text-white"
                              >
                                {copiedKey === 'gh-apk' ? (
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
                          </div>
                        )}
                      </div>

                      {/* Manual HTTPS APK URL Save */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleSaveApkLink(apkUrlInput);
                        }}
                        className="rounded-2xl border border-slate-800 bg-[#091426] p-4 space-y-2.5"
                      >
                        <label
                          htmlFor="admin-apk-url"
                          className="block text-xs font-bold text-white"
                        >
                          3. कोई भी तैयार APK डाउनलोड लिंक (https://) सेव करें
                        </label>
                        <div className="flex flex-col gap-2 sm:flex-row">
                          <input
                            id="admin-apk-url"
                            type="url"
                            value={apkUrlInput}
                            onChange={(e) => setApkUrlInput(e.target.value)}
                            placeholder="https://github.com/.../releases/latest/download/SYS-Electrical-Work.apk"
                            className="flex-1 min-h-[44px] rounded-xl border border-slate-700 bg-[#0F1F38] px-3.5 font-mono text-xs text-white"
                          />
                          <button
                            type="submit"
                            disabled={savingApkLink}
                            className="min-h-[44px] rounded-xl bg-yellow-400 px-4 text-xs font-bold text-slate-950 hover:bg-yellow-300 disabled:opacity-50"
                          >
                            {savingApkLink ? 'सेव हो रहा है...' : 'लिंक सेव करें'}
                          </button>
                          {apkInfo?.externalApkUrl && (
                            <button
                              type="button"
                              disabled={savingApkLink}
                              onClick={() => void handleSaveApkLink('')}
                              className="min-h-[44px] rounded-xl border border-red-500/40 px-3.5 text-xs font-semibold text-red-300 hover:bg-red-950/40"
                            >
                              हटाएं
                            </button>
                          )}
                        </div>
                      </form>

                      {/* Direct Binary .APK Upload to Server */}
                      <div className="rounded-2xl border border-slate-800 bg-[#091426] p-4 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-bold text-white">
                            4. तैयार .APK फ़ाइल सीधे यहाँ अपलोड करें (अधिकतम 65MB)
                          </div>
                          {apkInfo?.apkSource === 'local' && apkInfo.fileSizeBytes && (
                            <span className="font-mono text-[11px] text-emerald-300">
                              {(apkInfo.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB सक्रिय
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          यदि आपने GitHub Actions या Android Studio से <code>app-debug.apk</code>{' '}
                          डाउनलोड कर ली है, तो उसे सीधे यहाँ अपलोड कर दें ताकि हर ग्राहक को डायरेक्ट
                          डाउनलोड बटन दिखने लगे:
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-yellow-400/50 bg-[#0F1F38] px-4 text-xs font-bold text-yellow-300 hover:bg-yellow-400/10">
                            <Upload className="h-4 w-4" />
                            <span>
                              {uploadingApkFile
                                ? 'APK अपलोड हो रहा है...'
                                : '.APK फ़ाइल चुनें एवं अपलोड करें'}
                            </span>
                            <input
                              type="file"
                              accept=".apk,application/vnd.android.package-archive"
                              disabled={uploadingApkFile}
                              onChange={handleApkFileUpload}
                              className="hidden"
                            />
                          </label>
                          {apkInfo?.apkSource === 'local' && (
                            <button
                              type="button"
                              disabled={uploadingApkFile}
                              onClick={() => void handleDeleteUploadedApk()}
                              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-500/40 px-3.5 text-xs font-semibold text-red-300 hover:bg-red-950/40"
                            >
                              <Trash2 className="h-4 w-4" />
                              <span>अपलोडेड APK हटाएं</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Direct Local / Android Studio Instructions */}
                      <div className="rounded-2xl border border-slate-800 bg-[#091426] p-4">
                        <div className="text-xs font-bold text-slate-200">
                          4. लोकल कंप्यूटर / Android Studio से APK बनाने के चरण (<code>com.syselectrical.jaipur</code>)
                        </div>
                        <ol className="mt-2 list-decimal space-y-1 pl-4 text-[11px] leading-relaxed text-slate-300">
                          <li>नीचे दिए गए कमांड चलाकर <code>app-debug.apk</code> या Release APK बनाएं:</li>
                        </ol>
                        <pre className="mt-2 overflow-x-auto rounded-xl border border-slate-800 bg-[#0F1F38] p-3 font-mono text-[11px] text-yellow-300">
                          {`npm run build\nnpx cap sync android\ncd android && ./gradlew assembleDebug`}
                        </pre>
                        <p className="mt-2 text-[11px] text-slate-400">
                          बनी हुई फ़ाइल को <code>.data/SYS-Electrical-Work.apk</code> या{' '}
                          <code>android/app/build/outputs/apk/debug/app-debug.apk</code> में रखते ही{' '}
                          <code>/api/apk/download</code> स्वतः डाउनलोड शुरू कर देगा।
                        </p>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
