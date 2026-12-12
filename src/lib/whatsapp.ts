import {
  BOOKING_STATUS_LABEL,
  formatHindiDate,
  getBookingWarrantySummary,
  PAYMENT_STATUS_LABEL,
  VISITING_CHARGE,
} from '../constants/jaipurData';
import type {Booking} from '../types';

export function sanitizeWhatsappPhone(raw: string | undefined): string | undefined {
  if (!raw || typeof raw !== 'string') {
    return undefined;
  }
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10 && /^[6-9]\d{9}$/.test(digits)) {
    return `91${digits}`;
  }
  if (digits.length === 12 && digits.startsWith('91') && /^[6-9]\d{9}$/.test(digits.slice(2))) {
    return digits;
  }
  return undefined;
}

function formatLocationLines(booking: Booking): string[] {
  const lines: string[] = [];
  if (booking.locationLabel) {
    lines.push(`लोकेशन पिन: ${booking.locationLabel}`);
  }
  if (
    typeof booking.locationLat === 'number' &&
    typeof booking.locationLng === 'number' &&
    Number.isFinite(booking.locationLat) &&
    Number.isFinite(booking.locationLng)
  ) {
    lines.push(
      `गूगल मैप्स: https://www.google.com/maps?q=${booking.locationLat},${booking.locationLng}`
    );
  }
  return lines;
}

export function buildBookingWhatsAppText(
  booking: Booking,
  audience: 'customer' | 'electrician'
): string {
  const header =
    audience === 'electrician'
      ? '*SYS Electrical Work · इलेक्ट्रिशियन कार्य असाइनमेंट*'
      : '*SYS Electrical Work · जयपुर (बुकिंग विवरण)*';

  const lines: string[] = [
    header,
    `बुकिंग आईडी: *${booking.id}*`,
    `सेवा: ${booking.serviceNameHi}`,
    `स्थिति: ${BOOKING_STATUS_LABEL[booking.status]}`,
    `तारीख व समय: ${booking.date} · ${booking.timeSlot}`,
    `ग्राहक: ${booking.customerName} (+91 ${booking.customerPhone})`,
    `क्षेत्र: ${booking.area}`,
    `पता: ${booking.address}${booking.landmark ? ` (${booking.landmark})` : ''}`,
    ...formatLocationLines(booking),
  ];

  if (booking.notes) {
    lines.push(`समस्या / नोट: ${booking.notes}`);
  }

  lines.push(
    `अंतिम बिल राशि: *₹${booking.finalPayable}* (${
      booking.visitingAdjusted
        ? `₹${VISITING_CHARGE} विजिटिंग चार्ज समायोजित`
        : `केवल ₹${VISITING_CHARGE} विजिटिंग चार्ज`
    })`,
    `भुगतान स्थिति: ${PAYMENT_STATUS_LABEL[booking.paymentStatus]}`
  );

  if (booking.status === 'completed') {
    const w = getBookingWarrantySummary(booking);
    lines.push(
      w.isActive
        ? `सेवा वारंटी: सक्रिय (शेष ${w.remainingDays} दिन · समाप्ति ${formatHindiDate(w.expiresIso)})`
        : `सेवा वारंटी: ${w.warrantyDays} दिन (अवधि समाप्त)`
    );
  }

  if (audience === 'electrician') {
    lines.push('कृपया समय पर पहुंचकर कार्य से पहले ग्राहक को कॉल करें।');
  } else {
    lines.push('धन्यवाद! समय पर एवं सुरक्षित इलेक्ट्रिकल सेवा के लिए SYS Electrical Work।');
  }

  return lines.join('\n');
}

export function buildInvoiceWhatsAppText(booking: Booking): string {
  const methodText =
    booking.paymentMethod !== 'pending' ? ` (${booking.paymentMethod.toUpperCase()})` : '';
  const lines: string[] = [
    '*SYS Electrical Work · डिजिटल सेवा बिल रसीद*',
    `बुकिंग आईडी: *${booking.id}*`,
    `ग्राहक: ${booking.customerName} (+91 ${booking.customerPhone})`,
    `सेवा: ${booking.serviceNameHi}`,
    `तारीख व समय: ${booking.date} · ${booking.timeSlot}`,
    `पता: ${booking.area} — ${booking.address}`,
    '--- बिल विवरण ---',
    `सेवा शुल्क: ₹${booking.serviceAmount}`,
    `विजिटिंग एवं जांच शुल्क: +₹${VISITING_CHARGE}`,
  ];

  if (booking.visitingAdjusted) {
    lines.push(`सेवा लेने पर विजिटिंग समायोजन: -₹${VISITING_CHARGE}`);
  }

  lines.push(
    `*अंतिम देय राशि: ₹${booking.finalPayable}*`,
    `भुगतान स्थिति: ${PAYMENT_STATUS_LABEL[booking.paymentStatus]}${methodText}`
  );

  if (booking.status === 'completed') {
    const w = getBookingWarrantySummary(booking);
    lines.push(
      `रिपेयर वारंटी: ${w.warrantyDays} दिन (${
        w.isActive
          ? `सक्रिय · समाप्ति ${formatHindiDate(w.expiresIso)}`
          : 'अवधि समाप्त'
      })`
    );
  }

  lines.push('SYS Electrical Work चुनने के लिए धन्यवाद!');
  return lines.join('\n');
}

export function buildWhatsAppShareUrl(message: string, targetPhone?: string): string {
  const sanitized = sanitizeWhatsappPhone(targetPhone);
  const encodedText = encodeURIComponent(message);
  if (sanitized) {
    return `https://wa.me/${sanitized}?text=${encodedText}`;
  }
  return `https://wa.me/?text=${encodedText}`;
}

export async function copyShareText(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}
