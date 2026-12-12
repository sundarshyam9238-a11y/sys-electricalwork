import type {
  Booking,
  BookingStatus,
  ComplaintStatus,
  PaymentStatus,
  RecoveryStage,
  WarrantyClaimStatus,
} from '../types';

export const VISITING_CHARGE = 199;

export const JAIPUR_AREAS: string[] = [
  'मालवीय नगर (Malviya Nagar)',
  'वैशाली नगर (Vaishali Nagar)',
  'मानसरोवर (Mansarovar)',
  'जगतपुरा (Jagatpura)',
  'राजा पार्क (Raja Park)',
  'सी-स्कीम (C-Scheme)',
  'टोंक रोड (Tonk Road)',
  'झोटवाड़ा (Jhotwara)',
  'विद्याधर नगर (Vidyadhar Nagar)',
  'सांगानेर (Sanganer)',
  'सीतापुरा (Sitapura)',
  'प्रताप नगर (Pratap Nagar)',
  'अजमेर रोड (Ajmer Road)',
  'बापू नगर (Bapu Nagar)',
  'आमेर रोड (Amer Road)',
  'बगरू - आसपास क्षेत्र (Bagru)',
  'चौमूं - आसपास क्षेत्र (Chomu)',
  'बस्सी - आसपास क्षेत्र (Bassi)',
];

export const TIME_SLOTS: string[] = [
  '09:00 AM - 10:30 AM',
  '10:30 AM - 12:00 PM',
  '12:00 PM - 01:30 PM',
  '02:00 PM - 03:30 PM',
  '03:30 PM - 05:00 PM',
  '05:00 PM - 06:30 PM',
  '06:30 PM - 08:00 PM',
];

export const BOOKING_STATUS_LABEL: Record<BookingStatus, string> = {
  pending: 'प्रतीक्षारत',
  confirmed: 'कन्फर्म',
  in_progress: 'कार्य प्रगति पर',
  completed: 'कार्य पूर्ण',
  cancelled: 'रद्द',
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: 'भुगतान बाकी',
  paid: 'भुगतान पूर्ण',
  overdue: 'बकाया (देय)',
  notice_sent: 'वैधानिक नोटिस जारी',
};

export const RECOVERY_STAGE_LABEL: Record<RecoveryStage, string> = {
  none: 'कोई बकाया कार्रवाई नहीं',
  friendly_reminder: 'चरण 1: विनम्र भुगतान अनुस्मारक',
  formal_notice: 'चरण 2: 7-दिवसीय औपचारिक नोटिस',
  legal_notice: 'चरण 3: वैधानिक कानूनी वसूली नोटिस',
};

export const COMPLAINT_STATUS_LABEL: Record<ComplaintStatus, string> = {
  open: 'नई शिकायत',
  investigating: 'जांच जारी',
  resolved: 'समाधान पूर्ण',
};

export const WARRANTY_CLAIM_STATUS_LABEL: Record<WarrantyClaimStatus, string> = {
  requested: 'अनुरोध प्राप्त (जांच बाकी)',
  approved: 'पुनः विजिट स्वीकृत',
  resolved: 'वारंटी समाधान पूर्ण',
};

export const BOOKING_TERMS_HI: string[] = [
  'विजिटिंग एवं निरीक्षण शुल्क ₹199 है। यदि ग्राहक निरीक्षण के बाद सेवा लेता है, तो यह ₹199 अंतिम सेवा बिल में पूरी तरह समायोजित (Adjust) कर दिए जाएंगे।',
  'यदि ग्राहक केवल जांच/निरीक्षण करवाकर सेवा लेने से मना करता है, तो न्यूनतम विजिटिंग शुल्क ₹199 देय होगा।',
  'कार्य में उपयोग होने वाले अतिरिक्त इलेक्ट्रिकल पार्ट्स (MCB, वायर, सॉकेट, स्विच आदि) का शुल्क वास्तविक मूल्य या पूर्व-स्वीकृत दर के अनुसार अलग से देय होगा।',
  'सेवा समय पर पहुंचने के लिए ग्राहक को सही जयपुर पता, मोबाइल नंबर और कार्यस्थल पर सुरक्षित पहुंच उपलब्ध करानी होगी।',
  'कार्य पूर्ण होने के पश्चात 30 से 90 दिन की निर्धारित सर्विस वारंटी केवल SYS Electrical Work द्वारा किए गए श्रम कार्य पर लागू होगी (बिजली वोल्टेज उतार-चढ़ाव या जलने पर नहीं)।',
];

export const FAIR_PAYMENT_POLICY_HI = {
  intro:
    'SYS Electrical Work जयपुर में पारदर्शी मूल्य निर्धारण और निष्पक्ष भुगतान प्रणाली का पालन करता है। कार्य पूरा होने पर ग्राहक को डिजिटल या नकद रसीद प्रदान की जाती है।',
  principles: [
    'कार्य शुरू करने से पहले अनुमानित खर्च की स्पष्ट जानकारी दी जाती है।',
    'सेवा लेने पर ₹199 का विजिटिंग चार्ज अंतिम बिल से स्वतः घटा दिया जाता है।',
    'ग्राहक कार्य पूर्ण होने के तुरंत बाद UPI, कार्ड या नकद माध्यम से भुगतान कर सकते हैं।',
  ],
  recoverySteps: [
    {
      step: 'चरण 1 · विनम्र डिजिटल अनुस्मारक (1-3 दिन)',
      detail:
        'बकाया राशि होने पर ग्राहक को पंजीकृत मोबाइल नंबर पर विनम्र कॉल एवं SMS/व्हाट्सएप बिल विवरण भेजा जाता है।',
    },
    {
      step: 'चरण 2 · औपचारिक लिखित सूचना (4-10 दिन)',
      detail:
        'समय पर भुगतान न होने की स्थिति में कार्य प्रमाण व अंतिम बिल के साथ 7 दिनों के भीतर भुगतान हेतु औपचारिक सूचना दी जाती है।',
    },
    {
      step: 'चरण 3 · वैधानिक एवं न्यायिक वसूली प्रक्रिया (10 दिन के बाद)',
      detail:
        'लगातार अनदेखी करने पर भारतीय संविदा अधिनियम (Indian Contract Act, 1872) एवं जयपुर क्षेत्राधिकार के अंतर्गत पंजीकृत अधिवक्ता द्वारा वैधानिक नोटिस और कानूनी वसूली कार्रवाई की जाती है। किसी भी प्रकार का गैर-कानूनी दबाव या अभद्र व्यवहार पूर्णतः वर्जित है।',
    },
  ],
};

export function getNext7Days(): Array<{iso: string; dayShort: string; dateNum: string; monthShort: string}> {
  const days = ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'];
  const months = [
    'जन',
    'फर',
    'मार्च',
    'अप्रैल',
    'मई',
    'जून',
    'जुल',
    'अग',
    'सित',
    'अक्टू',
    'नव',
    'दिस',
  ];
  const result = [];
  const base = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    result.push({
      iso: `${yyyy}-${mm}-${dd}`,
      dayShort: i === 0 ? 'आज' : i === 1 ? 'कल' : days[d.getDay()],
      dateNum: String(d.getDate()),
      monthShort: months[d.getMonth()],
    });
  }
  return result;
}

export function formatHindiDate(iso: string | undefined): string {
  if (!iso) {
    return '—';
  }
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) {
    return '—';
  }
  const months = [
    'जनवरी',
    'फरवरी',
    'मार्च',
    'अप्रैल',
    'मई',
    'जून',
    'जुलाई',
    'अगस्त',
    'सितंबर',
    'अक्टूबर',
    'नवंबर',
    'दिसंबर',
  ];
  const d = new Date(ms);
  return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
}

export function getBookingWarrantySummary(booking: Booking) {
  const warrantyDays =
    typeof booking.warrantyDays === 'number' && Number.isFinite(booking.warrantyDays)
      ? Math.max(0, Math.round(booking.warrantyDays))
      : 30;
  const isCompleted = booking.status === 'completed';
  const startIso = booking.completedAt || booking.updatedAt || booking.createdAt;
  const startMs = Date.parse(startIso);
  const computedExpiryMs =
    !Number.isNaN(startMs) && warrantyDays > 0
      ? startMs + warrantyDays * 24 * 60 * 60 * 1000
      : NaN;
  const expiresIso =
    booking.warrantyExpiresAt ||
    (!Number.isNaN(computedExpiryMs) ? new Date(computedExpiryMs).toISOString() : undefined);
  const expiresMs = expiresIso ? Date.parse(expiresIso) : NaN;
  const now = Date.now();
  const totalMs = warrantyDays * 24 * 60 * 60 * 1000;
  const remainingMs =
    isCompleted && !Number.isNaN(expiresMs) ? Math.max(0, expiresMs - now) : 0;
  const remainingDays = remainingMs > 0 ? Math.ceil(remainingMs / (24 * 60 * 60 * 1000)) : 0;
  const isActive = isCompleted && warrantyDays > 0 && remainingMs > 0;
  const remainingPercent =
    isActive && totalMs > 0
      ? Math.min(100, Math.max(4, Math.round((remainingMs / totalMs) * 100)))
      : 0;

  return {
    warrantyDays,
    isCompleted,
    isActive,
    startIso,
    expiresIso,
    remainingDays,
    remainingPercent,
    claims: booking.warrantyClaims || [],
  };
}
