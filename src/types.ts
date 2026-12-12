export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled';

export type PaymentStatus = 'unpaid' | 'paid' | 'overdue' | 'notice_sent';

export type PaymentMethod = 'pending' | 'upi' | 'cash' | 'card';

export type RecoveryStage =
  | 'none'
  | 'friendly_reminder'
  | 'formal_notice'
  | 'legal_notice';

export type ComplaintStatus = 'open' | 'investigating' | 'resolved';

export type WarrantyClaimStatus = 'requested' | 'approved' | 'resolved';

export interface WarrantyClaim {
  id: string;
  issueHi: string;
  status: WarrantyClaimStatus;
  adminNoteHi: string;
  createdAt: string;
  updatedAt: string;
}

export interface ServiceItem {
  id: string;
  nameHi: string;
  categoryHi: string;
  price: number;
  durationHi: string;
  descriptionHi: string;
  warrantyHi: string;
  popular: boolean;
  active: boolean;
  iconKey: string;
  imageUrl?: string;
}

export interface Booking {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  area: string;
  address: string;
  landmark: string;
  locationLat?: number;
  locationLng?: number;
  locationLabel?: string;
  serviceId: string;
  serviceNameHi: string;
  date: string;
  timeSlot: string;
  notes: string;
  visitingCharge: number;
  serviceAmount: number;
  visitingAdjusted: boolean;
  finalPayable: number;
  termsAccepted: boolean;
  termsAcceptedAt: string;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  recoveryStage: RecoveryStage;
  recoveryNotes: string;
  paidAt?: string;
  warrantyDays: number;
  warrantyHi?: string;
  completedAt?: string;
  warrantyExpiresAt?: string;
  warrantyClaims?: WarrantyClaim[];
  createdAt: string;
  updatedAt: string;
}

export interface WorkMedia {
  id: string;
  titleHi: string;
  descriptionHi: string;
  area: string;
  categoryHi: string;
  mediaType: 'image' | 'video';
  url: string;
  createdAt: string;
}

export interface Review {
  id: string;
  customerId: string;
  customerName: string;
  customerPhoneMasked: string;
  bookingId?: string;
  serviceNameHi: string;
  rating: number;
  commentHi: string;
  adminReplyHi?: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  bookingId?: string;
  subjectHi: string;
  descriptionHi: string;
  status: ComplaintStatus;
  adminResponseHi: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerSummary {
  id: string;
  name: string;
  phone: string;
  defaultArea: string;
  defaultAddress: string;
  createdAt: string;
  bookingCount: number;
  totalSpent: number;
  pendingDue: number;
}

export type SessionUser =
  | {
      role: 'customer';
      id: string;
      name: string;
      phone: string;
      defaultArea: string;
      defaultAddress: string;
      defaultLocationLabel?: string;
      defaultLocationLat?: number;
      defaultLocationLng?: number;
    }
  | {
      role: 'admin';
      id: string;
      name: string;
      ownerPhone: string;
    };

export interface ApkInfo {
  apkAvailable: boolean;
  apkSource: 'local' | 'external' | 'none';
  apkDownloadUrl: string | null;
  externalApkUrl: string;
  fileName: string;
  fileSizeBytes: number | null;
  updatedAt: string | null;
}

export interface AppBootstrapData {
  services: ServiceItem[];
  media: WorkMedia[];
  reviews: Review[];
  adminConfigured: boolean;
  adminEnvManaged: boolean;
  ownerDisplayName: string;
  emergencyPhone: string;
  apkAvailable: boolean;
  apkDownloadUrl: string | null;
  apkSource: 'local' | 'external' | 'none';
}
