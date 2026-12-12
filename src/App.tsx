import {
  CalendarCheck,
  Home,
  Images,
  LogOut,
  Shield,
  Wrench,
  Zap,
} from 'lucide-react';
import {useCallback, useEffect, useState} from 'react';
import {AdminPanel} from './components/AdminPanel';
import {AuthModal} from './components/AuthModal';
import {BookingSheet} from './components/BookingSheet';
import {
  BookingsView,
  GalleryView,
  HomeView,
  ServicesView,
} from './components/CustomerViews';
import {EmergencySOSModal} from './components/EmergencySOSModal';
import {OfflineIndicator} from './components/OfflineIndicator';
import {PoliciesModal} from './components/PoliciesModal';
import {PWAInstallButton} from './components/PWAInstallButton';
import {JAIPUR_AREAS} from './constants/jaipurData';
import {api, setAuthToken} from './lib/api';
import type {
  AppBootstrapData,
  Booking,
  Complaint,
  Review,
  ServiceItem,
  SessionUser,
} from './types';

type ActiveTab = 'home' | 'services' | 'gallery' | 'bookings' | 'admin';

export default function App() {
  const [tab, setTab] = useState<ActiveTab>('home');
  const [selectedArea, setSelectedArea] = useState<string>(JAIPUR_AREAS[0]);
  const [selectedServiceCategory, setSelectedServiceCategory] = useState<string>('सभी');
  const [bootstrap, setBootstrap] = useState<AppBootstrapData | null>(null);
  const [user, setUser] = useState<SessionUser | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);

  const [bookingService, setBookingService] = useState<ServiceItem | null>(null);
  const [bookingPrefillNotes, setBookingPrefillNotes] = useState<string>('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState<'customer' | 'admin'>('customer');
  const [policiesState, setPoliciesState] = useState<{
    open: boolean;
    section: 'terms' | 'recovery';
  }>({open: false, section: 'terms'});
  const [sosModalOpen, setSosModalOpen] = useState(false);
  const [appGuideOpen, setAppGuideOpen] = useState(false);
  const [recentBookingId, setRecentBookingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const refreshBootstrap = useCallback(async () => {
    const data = await api.getBootstrap();
    setBootstrap(data);
  }, []);

  const refreshCustomerData = useCallback(async () => {
    const [bRes, cRes] = await Promise.all([api.getMyBookings(), api.getMyComplaints()]);
    setBookings(bRes.bookings);
    setComplaints(cRes.complaints);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [boot, me] = await Promise.all([api.getBootstrap(), api.getMe()]);
        if (!active) {
          return;
        }
        setBootstrap(boot);
        setUser(me.user);
        if (me.user?.role === 'customer') {
          if (me.user.defaultArea) {
            setSelectedArea(me.user.defaultArea);
          }
          await refreshCustomerData();
        } else if (me.user?.role === 'admin') {
          setTab('admin');
        }
      } catch {
        // Keep shell functional if offline cache serves
      }
    })();
    return () => {
      active = false;
    };
  }, [refreshCustomerData]);

  const handleAuthenticated = async (loggedInUser: SessionUser) => {
    setUser(loggedInUser);
    if (loggedInUser.role === 'admin') {
      await refreshBootstrap();
      setTab('admin');
      showToast('मालिक एडमिन पैनल में स्वागत है।');
    } else {
      if (loggedInUser.defaultArea) {
        setSelectedArea(loggedInUser.defaultArea);
      }
      await refreshCustomerData();
      showToast(`स्वागत है, ${loggedInUser.name}!`);
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore network error on logout
    }
    setAuthToken(null);
    setUser(null);
    setBookings([]);
    setComplaints([]);
    if (tab === 'admin') {
      setTab('home');
    }
    showToast('आप सफलतापूर्वक लॉगआउट हो गए हैं।');
  };

  const handleBooked = async (booking: Booking) => {
    setBookings((prev) => [booking, ...prev]);
    setRecentBookingId(booking.id);
    setTab('bookings');
    showToast(`बुकिंग ${booking.id} कन्फर्म हो गई! (₹199 विजिटिंग चार्ज सेवा लेने पर समायोजित होगा)`);
  };

  const handleReviewAdded = (review: Review) => {
    setBootstrap((prev) =>
      prev ? {...prev, reviews: [review, ...prev.reviews]} : prev
    );
  };

  const openCustomerAuth = () => {
    setAuthInitialMode('customer');
    setAuthModalOpen(true);
  };

  const openAdminAuth = () => {
    setAuthInitialMode('admin');
    setAuthModalOpen(true);
  };

  const services = bootstrap?.services || [];
  const media = bootstrap?.media || [];
  const reviews = bootstrap?.reviews || [];

  return (
    <div className="min-h-screen bg-[#091426] pb-20 text-slate-100 md:pb-10">
      {/* Compact 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#091426]/95 backdrop-blur-md">
        <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 md:h-16">
          {/* Zone 1: Single-line Brand Title */}
          <button
            type="button"
            onClick={() => setTab('home')}
            className="flex items-center gap-2 text-left text-base font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 sm:text-lg"
          >
            <Zap className="h-5 w-5 text-yellow-400" />
            <span>SYS Electrical Work</span>
          </button>

          {/* Zone 2: Single-line Navigation Links (Desktop) */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex">
            <button
              type="button"
              onClick={() => setTab('home')}
              className={`transition hover:text-yellow-400 whitespace-nowrap shrink-0 ${
                tab === 'home' ? 'text-yellow-400 underline underline-offset-8' : ''
              }`}
            >
              होम
            </button>
            <button
              type="button"
              onClick={() => setTab('services')}
              className={`transition hover:text-yellow-400 whitespace-nowrap shrink-0 ${
                tab === 'services' ? 'text-yellow-400 underline underline-offset-8' : ''
              }`}
            >
              सेवाएं
            </button>
            <button
              type="button"
              onClick={() => setTab('gallery')}
              className={`transition hover:text-yellow-400 whitespace-nowrap shrink-0 ${
                tab === 'gallery' ? 'text-yellow-400 underline underline-offset-8' : ''
              }`}
            >
              हमारा काम
            </button>
            <button
              type="button"
              onClick={() => setTab('bookings')}
              className={`transition hover:text-yellow-400 whitespace-nowrap shrink-0 ${
                tab === 'bookings' ? 'text-yellow-400 underline underline-offset-8' : ''
              }`}
            >
              मेरी बुकिंग
            </button>
            {user?.role === 'admin' && (
              <button
                type="button"
                onClick={() => setTab('admin')}
                className={`transition hover:text-yellow-400 whitespace-nowrap shrink-0 ${
                  tab === 'admin' ? 'text-yellow-400 underline underline-offset-8' : ''
                }`}
              >
                एडमिन पैनल
              </button>
            )}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            {user ? (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#0F1F38] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:border-yellow-400/50 whitespace-nowrap shrink-0"
              >
                <LogOut className="h-3.5 w-3.5 text-yellow-400" />
                <span>लॉगआउट</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={openCustomerAuth}
                className="min-h-[38px] rounded-xl bg-yellow-400 px-4 py-1.5 text-xs font-bold text-slate-950 transition hover:bg-yellow-300 whitespace-nowrap shrink-0"
              >
                OTP लॉगिन
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed left-1/2 top-16 z-40 w-[92%] max-w-md -translate-x-1/2 rounded-2xl border border-yellow-400/50 bg-[#0F1F38] px-4 py-3 text-center text-xs font-semibold text-yellow-300 shadow-2xl"
        >
          {toast}
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 md:py-8">
        {!bootstrap ? (
          <div className="rounded-3xl border border-slate-800 bg-[#0F1F38] p-12 text-center text-sm text-slate-300">
            SYS Electrical Work लोड हो रहा है...
          </div>
        ) : (
          <>
            {tab === 'home' && (
              <HomeView
                services={services}
                media={media}
                reviews={reviews}
                selectedArea={selectedArea}
                emergencyPhone={bootstrap.emergencyPhone || '9829000001'}
                onChangeArea={setSelectedArea}
                onSelectService={(srv) => setBookingService(srv)}
                onSelectCategory={(cat) => {
                  setSelectedServiceCategory(cat);
                  setTab('services');
                }}
                onNavigate={(next) => {
                  if (next === 'services') {
                    setSelectedServiceCategory('सभी');
                  }
                  setTab(next);
                }}
                onOpenPolicies={(section) => setPoliciesState({open: true, section})}
                onOpenSOS={() => setSosModalOpen(true)}
                onOpenAppDownload={() => setAppGuideOpen(true)}
              />
            )}

            {tab === 'services' && (
              <ServicesView
                services={services}
                selectedArea={selectedArea}
                initialCategory={selectedServiceCategory}
                ownerWhatsappPhone={bootstrap.emergencyPhone}
                onChangeArea={setSelectedArea}
                onSelectService={(srv, prefillNotes) => {
                  setBookingPrefillNotes(prefillNotes || '');
                  setBookingService(srv);
                }}
                onOpenSOS={() => setSosModalOpen(true)}
              />
            )}

            {tab === 'gallery' && <GalleryView media={media} />}

            {tab === 'bookings' && (
              <BookingsView
                user={user}
                bookings={bookings}
                complaints={complaints}
                services={services}
                ownerWhatsappPhone={bootstrap?.emergencyPhone}
                recentBookingId={recentBookingId}
                onRequireLogin={openCustomerAuth}
                onRefreshCustomerData={refreshCustomerData}
                onReviewAdded={handleReviewAdded}
                onOpenPolicies={(section) => setPoliciesState({open: true, section})}
              />
            )}

            {tab === 'admin' && user?.role === 'admin' && (
              <AdminPanel
                ownerName={user.name}
                ownerPhone={user.ownerPhone}
                adminEnvManaged={bootstrap.adminEnvManaged}
                onBootstrapRefresh={refreshBootstrap}
              />
            )}
          </>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="mx-auto mt-10 max-w-7xl border-t border-slate-800/80 px-4 py-8 text-xs text-slate-400 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="font-bold text-white">SYS Electrical Work · जयपुर (राजस्थान)</div>
            <p className="mt-1">
              विजिटिंग चार्ज ₹199 (सेवा लेने पर बिल में समायोजित) · सभी अधिकार सुरक्षित।
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <PWAInstallButton
              apkAvailable={bootstrap?.apkAvailable}
              apkDownloadUrl={bootstrap?.apkDownloadUrl}
              openGuide={appGuideOpen}
              onOpenGuideChange={setAppGuideOpen}
            />
            <button
              type="button"
              onClick={() => setPoliciesState({open: true, section: 'terms'})}
              className="hover:text-yellow-400 hover:underline"
            >
              बुकिंग शर्तें
            </button>
            <button
              type="button"
              onClick={() => setPoliciesState({open: true, section: 'recovery'})}
              className="hover:text-yellow-400 hover:underline"
            >
              निष्पक्ष भुगतान व वैधानिक नीति
            </button>
            {user?.role !== 'admin' && (
              <button
                type="button"
                onClick={openAdminAuth}
                className="inline-flex items-center gap-1 text-slate-300 hover:text-yellow-400"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>मालिक लॉगिन (Admin)</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Navigation Bar */}
      <nav
        aria-label="मोबाइल नेविगेशन"
        className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-800 bg-[#091426]/95 backdrop-blur-md md:hidden pb-safe"
      >
        <div
          className={`grid h-14 items-center ${
            user?.role === 'admin' ? 'grid-cols-5' : 'grid-cols-4'
          }`}
        >
          {(
            [
              {id: 'home', label: 'होम', icon: Home},
              {id: 'services', label: 'सेवाएं', icon: Wrench},
              {id: 'gallery', label: 'गैलरी', icon: Images},
              {id: 'bookings', label: 'बुकिंग', icon: CalendarCheck},
              ...(user?.role === 'admin'
                ? [{id: 'admin' as const, label: 'एडमिन', icon: Shield}]
                : []),
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex h-full flex-col items-center justify-center transition ${
                  active ? 'text-yellow-400' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-0.5 text-[10px] font-semibold tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Sheets */}
      <BookingSheet
        service={bookingService}
        user={user}
        selectedArea={selectedArea}
        initialNotes={bookingPrefillNotes}
        onClose={() => {
          setBookingService(null);
          setBookingPrefillNotes('');
        }}
        onRequireLogin={openCustomerAuth}
        onOpenPolicies={(section) => setPoliciesState({open: true, section})}
        onBooked={handleBooked}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        initialMode={authInitialMode}
        adminConfigured={bootstrap?.adminConfigured ?? false}
        adminEnvManaged={bootstrap?.adminEnvManaged ?? false}
        onAuthenticated={handleAuthenticated}
      />

      <PoliciesModal
        open={policiesState.open}
        onClose={() => setPoliciesState((p) => ({...p, open: false}))}
        initialSection={policiesState.section}
      />

      <EmergencySOSModal
        open={sosModalOpen}
        emergencyPhone={bootstrap?.emergencyPhone || '9829000001'}
        selectedArea={selectedArea}
        onClose={() => setSosModalOpen(false)}
        onBookFaultService={() => {
          const faultSrv =
            services.find((s) => s.id === 'srv-fault-repair') || services[0] || null;
          if (faultSrv) {
            setBookingService(faultSrv);
          } else {
            setTab('services');
          }
        }}
      />

      <OfflineIndicator />
    </div>
  );
}
