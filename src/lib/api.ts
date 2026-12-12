import type {
  ApkInfo,
  AppBootstrapData,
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
  SessionUser,
  WarrantyClaimStatus,
  WorkMedia,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function resolveMediaUrl(url: string): string {
  if (!url) {
    return '';
  }
  if (API_BASE && url.startsWith('/uploads/')) {
    return `${API_BASE}${url}`;
  }
  return url;
}

let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null) {
  inMemoryAuthToken = token;
}

async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const fullUrl = API_BASE && url.startsWith('/') ? `${API_BASE}${url}` : url;
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (inMemoryAuthToken) {
    headers.Authorization = `Bearer ${inMemoryAuthToken}`;
  }

  const res = await fetch(fullUrl, {
    ...options,
    credentials: 'include',
    headers,
  });

  const data = (await res.json().catch(() => ({}))) as {error?: string} & T;
  if (!res.ok) {
    throw new Error(data.error || 'अनुरोध पूरा नहीं हो सका। कृपया पुनः प्रयास करें।');
  }
  return data;
}

export const api = {
  getBootstrap: () => apiRequest<AppBootstrapData>('/api/bootstrap'),
  getMe: () => apiRequest<{user: SessionUser | null}>('/api/auth/me'),
  logout: () => apiRequest<{ok: boolean}>('/api/auth/logout', {method: 'POST'}),

  sendOtp: (phone: string) =>
    apiRequest<{ok: boolean; message: string; previewOtp?: string}>('/api/auth/send-otp', {
      method: 'POST',
      body: JSON.stringify({phone}),
    }),

  verifyOtp: (phone: string, otp: string, name?: string) =>
    apiRequest<{user: SessionUser; token: string}>('/api/auth/verify-otp', {
      method: 'POST',
      body: JSON.stringify({phone, otp, name}),
    }),

  claimAdmin: (ownerName: string, ownerPhone: string, passcode: string) =>
    apiRequest<{user: SessionUser; token: string}>('/api/admin/claim', {
      method: 'POST',
      body: JSON.stringify({ownerName, ownerPhone, passcode}),
    }),

  loginAdmin: (ownerPhone: string, passcode: string) =>
    apiRequest<{user: SessionUser; token: string}>('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ownerPhone, passcode}),
    }),

  changeAdminPasscode: (
    currentPasscode: string,
    newPasscode: string,
    newOwnerPhone?: string
  ) =>
    apiRequest<{ok: boolean}>('/api/admin/change-passcode', {
      method: 'POST',
      body: JSON.stringify({currentPasscode, newPasscode, newOwnerPhone}),
    }),

  getApkInfo: () => apiRequest<ApkInfo>('/api/apk/info'),

  saveAdminApkLink: (apkDownloadUrl: string) =>
    apiRequest<{ok: boolean; apkInfo: ApkInfo}>('/api/admin/apk-link', {
      method: 'POST',
      body: JSON.stringify({apkDownloadUrl}),
    }),

  uploadAdminApkFile: async (file: File) => {
    const fullUrl = API_BASE ? `${API_BASE}/api/admin/apk-upload` : '/api/admin/apk-upload';
    const headers: Record<string, string> = {
      'Content-Type': 'application/vnd.android.package-archive',
      'X-Requested-With': 'XMLHttpRequest',
    };
    if (inMemoryAuthToken) {
      headers.Authorization = `Bearer ${inMemoryAuthToken}`;
    }
    const res = await fetch(fullUrl, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: file,
    });
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      ok: boolean;
      apkInfo: ApkInfo;
    };
    if (!res.ok) {
      throw new Error(data.error || 'APK फ़ाइल अपलोड नहीं हो सकी।');
    }
    return data;
  },

  deleteAdminApkFile: () =>
    apiRequest<{ok: boolean; apkInfo: ApkInfo}>('/api/admin/apk-file', {
      method: 'DELETE',
    }),

  createBooking: (payload: {
    serviceId: string;
    customerName: string;
    area: string;
    address: string;
    landmark: string;
    locationLat?: number;
    locationLng?: number;
    locationLabel?: string;
    date: string;
    timeSlot: string;
    notes: string;
    termsAccepted: boolean;
    visitingAdjusted: boolean;
  }) =>
    apiRequest<{booking: Booking}>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyBookings: () => apiRequest<{bookings: Booking[]}>('/api/bookings/mine'),

  payBooking: (bookingId: string, paymentMethod: 'upi' | 'cash' | 'card') =>
    apiRequest<{booking: Booking}>(`/api/bookings/${encodeURIComponent(bookingId)}/pay`, {
      method: 'POST',
      body: JSON.stringify({paymentMethod}),
    }),

  submitWarrantyClaim: (bookingId: string, issueHi: string) =>
    apiRequest<{booking: Booking}>(
      `/api/bookings/${encodeURIComponent(bookingId)}/warranty-claim`,
      {
        method: 'POST',
        body: JSON.stringify({issueHi}),
      }
    ),

  submitReview: (payload: {
    rating: number;
    commentHi: string;
    serviceNameHi: string;
    bookingId?: string;
  }) =>
    apiRequest<{review: Review}>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMyComplaints: () => apiRequest<{complaints: Complaint[]}>('/api/complaints/mine'),

  submitComplaint: (payload: {
    subjectHi: string;
    descriptionHi: string;
    bookingId?: string;
  }) =>
    apiRequest<{complaint: Complaint}>('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getAdminDashboard: () =>
    apiRequest<{
      services: ServiceItem[];
      bookings: Booking[];
      customers: CustomerSummary[];
      complaints: Complaint[];
      media: WorkMedia[];
      reviews: Review[];
    }>('/api/admin/dashboard'),

  updateAdminBooking: (
    id: string,
    payload: Partial<{
      status: BookingStatus;
      serviceAmount: number;
      visitingAdjusted: boolean;
      paymentStatus: PaymentStatus;
      paymentMethod: PaymentMethod;
      recoveryStage: RecoveryStage;
      recoveryNotes: string;
      warrantyDays: number;
    }>
  ) =>
    apiRequest<{booking: Booking}>(`/api/admin/bookings/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  updateWarrantyClaim: (
    bookingId: string,
    claimId: string,
    payload: {status: WarrantyClaimStatus; adminNoteHi: string}
  ) =>
    apiRequest<{booking: Booking}>(
      `/api/admin/bookings/${encodeURIComponent(bookingId)}/warranty-claim/${encodeURIComponent(claimId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }
    ),

  createService: (payload: {
    nameHi: string;
    categoryHi: string;
    price: number;
    durationHi: string;
    descriptionHi: string;
    warrantyHi: string;
    popular: boolean;
  }) =>
    apiRequest<{service: ServiceItem}>('/api/admin/services', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateService: (
    id: string,
    payload: Partial<{
      nameHi: string;
      categoryHi: string;
      price: number;
      durationHi: string;
      descriptionHi: string;
      active: boolean;
      popular: boolean;
    }>
  ) =>
    apiRequest<{service: ServiceItem}>(`/api/admin/services/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteService: (id: string) =>
    apiRequest<{ok: boolean}>(`/api/admin/services/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  uploadWorkMedia: (payload: {
    titleHi: string;
    descriptionHi: string;
    area: string;
    categoryHi: string;
    dataUrl: string;
  }) =>
    apiRequest<{media: WorkMedia}>('/api/admin/media', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteWorkMedia: (id: string) =>
    apiRequest<{ok: boolean}>(`/api/admin/media/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  updateComplaint: (
    id: string,
    payload: {status: ComplaintStatus; adminResponseHi: string}
  ) =>
    apiRequest<{complaint: Complaint}>(`/api/admin/complaints/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  replyReview: (id: string, adminReplyHi: string) =>
    apiRequest<{review: Review}>(`/api/admin/reviews/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({adminReplyHi}),
    }),

  deleteReview: (id: string) =>
    apiRequest<{ok: boolean}>(`/api/admin/reviews/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
