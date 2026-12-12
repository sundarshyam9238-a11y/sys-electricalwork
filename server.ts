import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import {createServer as createViteServer} from 'vite';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(__dirname, '.data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'db.json');
const DIST_DIR = path.resolve(__dirname, 'dist');

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const COOKIE_NAME = 'sys_electrical_session';
const VISITING_CHARGE = 199;

interface ServiceRecord {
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

interface CustomerRecord {
  id: string;
  name: string;
  phone: string;
  defaultArea: string;
  defaultAddress: string;
  defaultLocationLabel?: string;
  defaultLocationLat?: number;
  defaultLocationLng?: number;
  createdAt: string;
}

interface WarrantyClaimRecord {
  id: string;
  issueHi: string;
  status: 'requested' | 'approved' | 'resolved';
  adminNoteHi: string;
  createdAt: string;
  updatedAt: string;
}

interface BookingRecord {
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
  status: 'pending' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
  paymentStatus: 'unpaid' | 'paid' | 'overdue' | 'notice_sent';
  paymentMethod: 'pending' | 'upi' | 'cash' | 'card';
  recoveryStage: 'none' | 'friendly_reminder' | 'formal_notice' | 'legal_notice';
  recoveryNotes: string;
  paidAt?: string;
  warrantyDays: number;
  warrantyHi?: string;
  completedAt?: string;
  warrantyExpiresAt?: string;
  warrantyClaims?: WarrantyClaimRecord[];
  createdAt: string;
  updatedAt: string;
}

interface WorkMediaRecord {
  id: string;
  titleHi: string;
  descriptionHi: string;
  area: string;
  categoryHi: string;
  mediaType: 'image' | 'video';
  url: string;
  createdAt: string;
}

interface ReviewRecord {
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

interface ComplaintRecord {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  bookingId?: string;
  subjectHi: string;
  descriptionHi: string;
  status: 'open' | 'investigating' | 'resolved';
  adminResponseHi: string;
  createdAt: string;
  updatedAt: string;
}

interface AdminConfigRecord {
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  passcodeSalt: string;
  passcodeHash: string;
  claimedAt: string;
}

interface DatabaseSchema {
  adminConfig: AdminConfigRecord | null;
  apkDownloadUrl?: string;
  services: ServiceRecord[];
  deletedSeedServiceIds?: string[];
  customers: CustomerRecord[];
  bookings: BookingRecord[];
  media: WorkMediaRecord[];
  reviews: ReviewRecord[];
  complaints: ComplaintRecord[];
}

interface OtpEntry {
  phone: string;
  salt: string;
  hash: string;
  expiresAt: number;
  attempts: number;
}

interface SessionPayload {
  role: 'customer' | 'admin';
  id: string;
  phone: string;
  exp: number;
}

const otpStore = new Map<string, OtpEntry>();

function ensureDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, {recursive: true});
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, {recursive: true});
  }
}

function getDefaultDatabase(): DatabaseSchema {
  const now = new Date().toISOString();
  return {
    adminConfig: null,
    services: [
      {
        id: 'srv-mcb-panel',
        nameHi: 'MCB बॉक्स एवं डिस्ट्रीब्यूशन पैनल रिपेयर',
        categoryHi: 'पैनल एवं सुरक्षा',
        price: 499,
        durationHi: '45 - 60 मिनट',
        descriptionHi: 'मेन स्विच, RCCB/ELCB इंस्टॉलेशन, ट्रिपिंग फॉल्ट जांच एवं पैनल अपग्रेड।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: true,
        active: true,
        iconKey: 'shield',
        imageUrl: '/src/assets/images/work_panel_wiring_1797086559560.jpg',
      },
      {
        id: 'srv-house-wiring',
        nameHi: 'कम्प्लीट होम वायरिंग एवं री-वायरिंग',
        categoryHi: 'वायरिंग',
        price: 1299,
        durationHi: '2 - 4 घंटे',
        descriptionHi: 'नए घर या कमरे के लिए फ्लेम-रिटार्डेंट कॉपर वायरिंग और सुरक्षित कंड्यूट फिटिंग।',
        warrantyHi: '90 दिन की कार्य वारंटी',
        popular: true,
        active: true,
        iconKey: 'cable',
      },
      {
        id: 'srv-inverter-setup',
        nameHi: 'इनवर्टर एवं बैटरी इंस्टॉलेशन',
        categoryHi: 'पावर बैकअप',
        price: 699,
        durationHi: '60 - 90 मिनट',
        descriptionHi: 'सिंगल/डबल बैटरी इनवर्टर कनेक्शन, आइसोलेटर स्विच और सही फेज लोड बैलेंसिंग।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: true,
        active: true,
        iconKey: 'battery',
        imageUrl: '/src/assets/images/work_inverter_setup_1797086559310.jpg',
      },
      {
        id: 'srv-fan-light',
        nameHi: 'सीलिंग फैन, झूमर एवं फैंसी लाइट फिटिंग',
        categoryHi: 'लाइटिंग एवं उपकरण',
        price: 349,
        durationHi: '30 - 45 मिनट',
        descriptionHi: 'BLDC फैन, झूमर, कोव LED स्ट्रिप लाइट और वॉल ब्रैकेट लैंप की सटीक इंस्टॉलेशन।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: false,
        active: true,
        iconKey: 'lightbulb',
        imageUrl: '/src/assets/images/work_chandelier_lighting_1797086559872.jpg',
      },
      {
        id: 'srv-ac-point',
        nameHi: 'AC पावर पॉइंट एवं हैवी लोड सॉकेट',
        categoryHi: 'पावर पॉइंट',
        price: 549,
        durationHi: '45 मिनट',
        descriptionHi: '1.5/2 टन AC के लिए 25A-32A मेटल क्लैड सॉकेट, 4mm/6mm वायर और डेडिकेटेड MCB।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: true,
        active: true,
        iconKey: 'plug',
      },
      {
        id: 'srv-fault-repair',
        nameHi: 'शॉर्ट सर्किट एवं फॉल्ट डायग्नोसिस',
        categoryHi: 'इमरजेंसी रिपेयर',
        price: 399,
        durationHi: '45 मिनट',
        descriptionHi: 'अचानक बिजली गुल होना, वायरिंग में स्पार्किंग या अर्थिंग लीकेज की तुरंत जांच व समाधान।',
        warrantyHi: '15 दिन की सर्विस वारंटी',
        popular: false,
        active: true,
        iconKey: 'zap',
      },
      {
        id: 'srv-switchboard',
        nameHi: 'मॉड्यूलर स्विचबोर्ड एवं सॉकेट बदलाव',
        categoryHi: 'स्विच एवं सॉकेट',
        price: 299,
        durationHi: '30 मिनट',
        descriptionHi: 'जले या ढीले स्विच, रेगुलेटर, 6A/16A सॉकेट और USB चार्जिंग मॉड्यूल बदलना।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: false,
        active: true,
        iconKey: 'toggle',
      },
      {
        id: 'srv-earthing',
        nameHi: 'कॉपर प्लेट अर्थिंग एवं सर्ज प्रोटेक्शन',
        categoryHi: 'अर्थिंग एवं सेफ्टी',
        price: 1899,
        durationHi: '2 - 3 घंटे',
        descriptionHi: 'कमर्शियल व घरेलू सुरक्षा हेतु केमिकल/कॉपर अर्थिंग पिट और वोल्टेज प्रोटेक्शन।',
        warrantyHi: '180 दिन की जांच वारंटी',
        popular: false,
        active: true,
        iconKey: 'shieldCheck',
      },
      {
        id: 'srv-geyser-wiring',
        nameHi: 'गीजर, वॉटर हीटर एवं बाथरूम पावर पॉइंट',
        categoryHi: 'उपकरण इंस्टॉलेशन',
        price: 449,
        durationHi: '45 मिनट',
        descriptionHi: 'इलेक्ट्रिक/इंस्टेंट गीजर इंस्टॉलेशन, 16A डबल-पोल स्विच, थर्मोस्टेट और ऑटो-कट जांच।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: true,
        active: true,
        iconKey: 'plug',
      },
      {
        id: 'srv-submersible-motor',
        nameHi: 'सबमर्सिबल मोटर, पंप एवं ऑटो स्टार्टर रिपेयर',
        categoryHi: 'मोटर एवं पंप',
        price: 599,
        durationHi: '60 मिनट',
        descriptionHi: 'पानी की मोटर, कैपेसिटर बदलाव, डिजिटल ऑटो स्टार्टर पैनल और टैंक ओवरफ्लो सेंसर।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: true,
        active: true,
        iconKey: 'gauge',
      },
      {
        id: 'srv-changeover-3phase',
        nameHi: '3-फेज लोड बैलेंसिंग एवं चेंजओवर स्विच',
        categoryHi: 'पैनल एवं सुरक्षा',
        price: 799,
        durationHi: '60 - 90 मिनट',
        descriptionHi: 'जेनरेटर व मेन सप्लाई ऑटो/मैनुअल चेंजओवर, फेज सेलेक्टर और मेन पैनल लोड संतुलन।',
        warrantyHi: '60 दिन की कार्य वारंटी',
        popular: false,
        active: true,
        iconKey: 'shield',
      },
      {
        id: 'srv-stabilizer-ups',
        nameHi: 'मेनलाइन वोल्टेज स्टेबलाइज़र एवं UPS फिटिंग',
        categoryHi: 'पावर बैकअप',
        price: 649,
        durationHi: '60 मिनट',
        descriptionHi: 'पूरे घर या शॉप के लिए ऑटोमैटिक स्टेबलाइज़र, बाईपास स्विच एवं वोल्टेज टेस्टिंग।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: false,
        active: true,
        iconKey: 'battery',
      },
      {
        id: 'srv-chimney-exhaust',
        nameHi: 'किचन चिमनी, एग्जॉस्ट फैन एवं इंडक्शन पॉइंट',
        categoryHi: 'उपकरण इंस्टॉलेशन',
        price: 399,
        durationHi: '45 मिनट',
        descriptionHi: 'किचन एग्जॉस्ट फैन फिटिंग, चिमनी पावर सॉकेट एवं हैवी कुकिंग लोड लाइन कनेक्शन।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: false,
        active: true,
        iconKey: 'wrench',
      },
      {
        id: 'srv-ev-charger',
        nameHi: 'इलेक्ट्रिक वाहन (EV) होम चार्जर पॉइंट सेटअप',
        categoryHi: 'EV एवं सोलर',
        price: 999,
        durationHi: '90 मिनट',
        descriptionHi: 'EV स्कूटर व कार चार्जर के लिए 6mm आर्मर्ड केबल, RCBO एवं वेदरप्रूफ पावर बॉक्स।',
        warrantyHi: '90 दिन की कार्य वारंटी',
        popular: false,
        active: true,
        iconKey: 'sun',
      },
      {
        id: 'srv-solar-dc',
        nameHi: 'सोलर इन्वर्टर AC/DC वायरिंग एवं प्रोटेक्शन',
        categoryHi: 'EV एवं सोलर',
        price: 1199,
        durationHi: '2 घंटे',
        descriptionHi: 'रूफटॉप सोलर DCDB/ACDB जंक्शन बॉक्स, MC4 कनेक्टर और नेट-मीटर रेडी वायरिंग।',
        warrantyHi: '90 दिन की कार्य वारंटी',
        popular: false,
        active: true,
        iconKey: 'sun',
      },
      {
        id: 'srv-outdoor-gate-light',
        nameHi: 'गार्डन, गेट, टेरेस व दुकान साइनबोर्ड लाइटिंग',
        categoryHi: 'लाइटिंग एवं उपकरण',
        price: 499,
        durationHi: '60 मिनट',
        descriptionHi: 'वाटरप्रूफ IP65 आउटडोर लाइटिंग, गेट पिलर लैंप, ग्लो-साइनबोर्ड व डे-नाइट टाइमर।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: false,
        active: true,
        iconKey: 'lightbulb',
      },
      {
        id: 'srv-commercial-office',
        nameHi: 'दुकान, शोरूम, ऑफिस व गोदाम इलेक्ट्रिकल वर्क',
        categoryHi: 'कमर्शियल व इंडस्ट्रियल',
        price: 1499,
        durationHi: '3 - 5 घंटे',
        descriptionHi: 'कमर्शियल ट्रैक लाइट, 3-फेज पैनल, कंप्यूटर वर्कस्टेशन पावर व संपूर्ण वायरिंग।',
        warrantyHi: '90 दिन की कार्य वारंटी',
        popular: false,
        active: true,
        iconKey: 'building',
      },
      {
        id: 'srv-concealed-piping',
        nameHi: 'नया मकान कंसील्ड पाइपिंग व स्लैब कंड्यूट',
        categoryHi: 'वायरिंग',
        price: 1599,
        durationHi: '3 - 6 घंटे',
        descriptionHi: 'छत स्लैब पाइप लेआउट, दीवार झिरी (Wall Chasing) और मेटल जंक्शन बॉक्स फिटिंग।',
        warrantyHi: '180 दिन की जांच वारंटी',
        popular: false,
        active: true,
        iconKey: 'cable',
      },
      {
        id: 'srv-bell-cctv-power',
        nameHi: 'डोरबेल, इंटरकॉम, Wi-Fi व CCTV पावर वायरिंग',
        categoryHi: 'स्विच एवं सॉकेट',
        price: 349,
        durationHi: '40 मिनट',
        descriptionHi: 'स्मार्ट डोरबेल, वीडियो डोर फोन, राउटर UPS बैकअप और CCTV पावर सप्लाई वायरिंग।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: false,
        active: true,
        iconKey: 'toggle',
      },
      {
        id: 'srv-full-home-check',
        nameHi: 'सम्पूर्ण होम इलेक्ट्रिकल सेफ्टी ऑडिट एवं रिपेयर',
        categoryHi: 'अर्थिंग एवं सेफ्टी',
        price: 599,
        durationHi: '60 - 75 मिनट',
        descriptionHi: 'अर्थिंग लीकेज टेस्ट, लोड बैलेंस जांच, वायर इंसुलेशन टेस्ट और सभी स्विचबोर्ड सर्विस।',
        warrantyHi: '30 दिन की सर्विस वारंटी',
        popular: false,
        active: true,
        iconKey: 'shieldCheck',
      },
    ],
    deletedSeedServiceIds: [],
    customers: [],
    bookings: [],
    media: [
      {
        id: 'med-panel-1',
        titleHi: 'मॉडर्न 3-फेज MCB डिस्ट्रीब्यूशन पैनल',
        descriptionHi: 'मालवीय नगर, जयपुर में पूरे विला के लिए डिजिटल वोल्टेज इंडिकेटर और क्लीन कलर-कोडेड वायरिंग।',
        area: 'मालवीय नगर (Malviya Nagar)',
        categoryHi: 'पैनल एवं सुरक्षा',
        mediaType: 'image',
        url: '/src/assets/images/work_panel_wiring_1797086559560.jpg',
        createdAt: now,
      },
      {
        id: 'med-lighting-2',
        titleHi: 'लिविंग रूम झूमर एवं वार्म कोव लाइटिंग',
        descriptionHi: 'वैशाली नगर, जयपुर में ड्यूल-ज़ोन डिमेबल LED कोव लाइट और ब्रास झूमर फिटिंग।',
        area: 'वैशाली नगर (Vaishali Nagar)',
        categoryHi: 'लाइटिंग एवं उपकरण',
        mediaType: 'image',
        url: '/src/assets/images/work_chandelier_lighting_1797086559872.jpg',
        createdAt: now,
      },
      {
        id: 'med-inverter-3',
        titleHi: 'होम इनवर्टर एवं लिथियम बैकअप सेटअप',
        descriptionHi: 'मानसरोवर, जयपुर में रोटरी आइसोलेटर स्विच और कंड्यूट पाइपिंग के साथ सुरक्षित इनवर्टर इंस्टॉलेशन।',
        area: 'मानसरोवर (Mansarovar)',
        categoryHi: 'पावर बैकअप',
        mediaType: 'image',
        url: '/src/assets/images/work_inverter_setup_1797086559310.jpg',
        createdAt: now,
      },
    ],
    reviews: [
      {
        id: 'rev-seed-1',
        customerId: 'cust-seed-1',
        customerName: 'राजेश शर्मा',
        customerPhoneMasked: '98290***41',
        serviceNameHi: 'MCB बॉक्स एवं डिस्ट्रीब्यूशन पैनल रिपेयर',
        rating: 5,
        commentHi: 'समय पर इलेक्ट्रिशियन आए और पूरे पैनल का फॉल्ट 40 मिनट में ठीक कर दिया। ₹199 विजिटिंग चार्ज फाइनल बिल में एडजस्ट हो गया।',
        adminReplyHi: 'धन्यवाद राजेश जी! SYS Electrical Work पर भरोसा जताने के लिए आभार।',
        createdAt: now,
      },
      {
        id: 'rev-seed-2',
        customerId: 'cust-seed-2',
        customerName: 'अनिता अग्रवाल',
        customerPhoneMasked: '94140***82',
        serviceNameHi: 'सीलिंग फैन, झूमर एवं फैंसी लाइट फिटिंग',
        rating: 5,
        commentHi: 'वैशाली नगर में हमारे नए घर की लाइटिंग और फैन फिटिंग बहुत सफाई से की गई। रेट बिल्कुल पारदर्शी हैं।',
        createdAt: now,
      },
    ],
    complaints: [],
  };
}

function readDb(): DatabaseSchema {
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const initial = getDefaultDatabase();
    writeDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    const defaultServices = getDefaultDatabase().services;
    const deletedSeeds = new Set(
      Array.isArray(parsed.deletedSeedServiceIds) ? parsed.deletedSeedServiceIds : []
    );
    const existingServices = Array.isArray(parsed.services)
      ? parsed.services
      : defaultServices;
    const existingIds = new Set(existingServices.map((s) => s.id));
    const missingSeeds = defaultServices.filter(
      (s) => !existingIds.has(s.id) && !deletedSeeds.has(s.id)
    );
    const mergedServices =
      missingSeeds.length > 0 ? [...existingServices, ...missingSeeds] : existingServices;

    const db: DatabaseSchema = {
      adminConfig: parsed.adminConfig ?? null,
      apkDownloadUrl: typeof parsed.apkDownloadUrl === 'string' ? parsed.apkDownloadUrl : '',
      services: mergedServices,
      deletedSeedServiceIds: Array.from(deletedSeeds),
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      media: Array.isArray(parsed.media) ? parsed.media : [],
      reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
    };
    if (missingSeeds.length > 0) {
      writeDb(db);
    }
    return db;
  } catch {
    const fallback = getDefaultDatabase();
    writeDb(fallback);
    return fallback;
  }
}

function writeDb(data: DatabaseSchema) {
  ensureDirectories();
  const tempFile = path.resolve(DATA_DIR, `db.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

function hashSecret(secret: string, salt: string): string {
  return crypto.scryptSync(secret, salt, 64).toString('hex');
}

function safeEqualHex(aHex: string, bHex: string): boolean {
  const aBuf = Buffer.from(aHex, 'hex');
  const bBuf = Buffer.from(bHex, 'hex');
  if (aBuf.length !== bBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(aBuf, bBuf);
}

function safeEqualText(a: string, b: string): boolean {
  const aHash = crypto.createHash('sha256').update(a).digest();
  const bHash = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(aHash, bHash);
}

function signSession(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySession(token: string | undefined): SessionPayload | null {
  if (!token || typeof token !== 'string') {
    return null;
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return null;
  }
  const [encoded, sig] = parts;
  if (!encoded || !sig) {
    return null;
  }
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    if (parsed.role !== 'customer' && parsed.role !== 'admin') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!cookieHeader) {
    return result;
  }
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      result[k] = v;
    }
  }
  return result;
}

function setSessionCookie(res: Response, token: string) {
  const maxAgeSec = 7 * 24 * 60 * 60;
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSec}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function clearSessionCookie(res: Response) {
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

function extractSession(req: Request): {payload: SessionPayload; fromCookieOnly: boolean} | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verified = verifySession(token);
    if (verified) {
      return {payload: verified, fromCookieOnly: false};
    }
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[COOKIE_NAME];
  const verified = verifySession(cookieToken);
  if (verified) {
    return {payload: verified, fromCookieOnly: true};
  }
  return null;
}

function verifyMutationCsrf(req: Request): boolean {
  const xrw = req.headers['x-requested-with'];
  if (xrw === 'XMLHttpRequest') {
    return true;
  }
  const origin = req.headers.origin;
  const host = (req.headers['x-forwarded-host'] || req.headers.host) as string | undefined;
  if (origin && host) {
    try {
      const parsedOrigin = new URL(origin);
      return parsedOrigin.host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function requireCustomer(req: Request, res: Response, next: NextFunction) {
  const session = extractSession(req);
  if (!session || session.payload.role !== 'customer') {
    res.status(401).json({error: 'कृपया पहले अपने मोबाइल नंबर और OTP से लॉगिन करें।'});
    return;
  }
  if (session.fromCookieOnly && req.method !== 'GET' && !verifyMutationCsrf(req)) {
    res.status(403).json({error: 'सुरक्षा सत्यापन विफल रहा।'});
    return;
  }
  res.locals.session = session.payload;
  next();
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const session = extractSession(req);
  if (!session || session.payload.role !== 'admin') {
    res.status(403).json({error: 'यह सेक्शन केवल SYS Electrical Work के मालिक (Admin) के लिए है।'});
    return;
  }
  if (session.fromCookieOnly && req.method !== 'GET' && !verifyMutationCsrf(req)) {
    res.status(403).json({error: 'सुरक्षा सत्यापन विफल रहा।'});
    return;
  }
  res.locals.session = session.payload;
  next();
}

function sanitizePhone(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const digits = raw.replace(/\D/g, '');
  const trimmed = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  if (!/^[6-9]\d{9}$/.test(trimmed)) {
    return null;
  }
  return trimmed;
}

function maskPhone(phone: string): string {
  if (phone.length !== 10) {
    return phone;
  }
  return `${phone.slice(0, 5)}***${phone.slice(8)}`;
}

function cleanText(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') {
    return '';
  }
  return raw.trim().slice(0, maxLen);
}

function computeFinalPayable(serviceAmount: number, visitingAdjusted: boolean): number {
  const safeService = Math.max(0, Math.round(serviceAmount));
  if (visitingAdjusted) {
    // Customer takes service: Visiting ₹199 + Service - ₹199 adjustment = Service Amount
    return safeService;
  }
  return VISITING_CHARGE;
}

function parseWarrantyDays(warrantyHi: string | undefined): number {
  if (!warrantyHi || typeof warrantyHi !== 'string') {
    return 30;
  }
  const match = warrantyHi.match(/\d+/);
  if (!match) {
    return 30;
  }
  const parsed = Number(match[0]);
  if (!Number.isFinite(parsed)) {
    return 30;
  }
  return Math.min(365, Math.max(0, Math.round(parsed)));
}

function computeWarrantyExpiry(completedAtIso: string, warrantyDays: number): string | undefined {
  if (warrantyDays <= 0) {
    return undefined;
  }
  const baseMs = Date.parse(completedAtIso);
  if (Number.isNaN(baseMs)) {
    return undefined;
  }
  return new Date(baseMs + warrantyDays * 24 * 60 * 60 * 1000).toISOString();
}

const LOCAL_APK_CANDIDATES = [
  path.resolve(__dirname, 'android/app/build/outputs/apk/release/app-release.apk'),
  path.resolve(__dirname, 'android/app/build/outputs/apk/debug/app-debug.apk'),
  path.resolve(DATA_DIR, 'SYS-Electrical-Work.apk'),
];

function isValidExternalApkUrl(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 500) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return null;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function resolveApkInfo(db: DatabaseSchema) {
  for (const candidate of LOCAL_APK_CANDIDATES) {
    if (fs.existsSync(candidate)) {
      try {
        const stats = fs.statSync(candidate);
        if (stats.isFile() && stats.size > 0) {
          return {
            apkAvailable: true,
            apkSource: 'local' as const,
            apkDownloadUrl: '/api/apk/download',
            localFilePath: candidate,
            externalApkUrl: isValidExternalApkUrl(process.env.APK_DOWNLOAD_URL || db.apkDownloadUrl) || '',
            fileName: 'SYS-Electrical-Work.apk',
            fileSizeBytes: stats.size,
            updatedAt: stats.mtime.toISOString(),
          };
        }
      } catch {
        // continue checking other paths
      }
    }
  }

  const externalUrl =
    isValidExternalApkUrl(process.env.APK_DOWNLOAD_URL) ||
    isValidExternalApkUrl(db.apkDownloadUrl);
  if (externalUrl) {
    return {
      apkAvailable: true,
      apkSource: 'external' as const,
      apkDownloadUrl: '/api/apk/download',
      localFilePath: null,
      externalApkUrl: externalUrl,
      fileName: 'SYS-Electrical-Work.apk',
      fileSizeBytes: null,
      updatedAt: null,
    };
  }

  return {
    apkAvailable: false,
    apkSource: 'none' as const,
    apkDownloadUrl: null,
    localFilePath: null,
    externalApkUrl: '',
    fileName: 'SYS-Electrical-Work.apk',
    fileSizeBytes: null,
    updatedAt: null,
  };
}

async function startServer() {
  ensureDirectories();
  const app = express();
  app.set('trust proxy', 1);

  // Allow Capacitor Android APK WebView origins while rejecting arbitrary third-party origins
  const allowedOrigins = new Set<string>([
    'https://localhost',
    'http://localhost',
    'capacitor://localhost',
    'ionic://localhost',
  ]);
  if (process.env.APP_URL) {
    try {
      allowedOrigins.add(new URL(process.env.APP_URL).origin);
    } catch {
      // ignore invalid APP_URL
    }
  }
  app.use((req: Request, res: Response, next: NextFunction) => {
    const origin = req.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,DELETE,OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type,Authorization,X-Requested-With'
      );
      if (req.method === 'OPTIONS') {
        res.status(204).end();
        return;
      }
    }
    next();
  });

  app.use(express.json({limit: '25mb'}));

  // Serve uploaded media safely with strict path confinement
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|mp4|webm|mov)$/.test(rawName)) {
      res.status(400).send('Invalid file name');
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, rawName);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).send('Not found');
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true, app: 'SYS Electrical Work'});
  });

  app.get('/api/apk/info', (_req: Request, res: Response) => {
    const db = readDb();
    const info = resolveApkInfo(db);
    res.json({
      apkAvailable: info.apkAvailable,
      apkSource: info.apkSource,
      apkDownloadUrl: info.apkDownloadUrl,
      externalApkUrl: info.externalApkUrl,
      fileName: info.fileName,
      fileSizeBytes: info.fileSizeBytes,
      updatedAt: info.updatedAt,
    });
  });

  app.get('/api/apk/download', (_req: Request, res: Response) => {
    const db = readDb();
    const info = resolveApkInfo(db);
    if (info.apkSource === 'local' && info.localFilePath && fs.existsSync(info.localFilePath)) {
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', 'attachment; filename="SYS-Electrical-Work.apk"');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.sendFile(info.localFilePath);
      return;
    }
    if (info.apkSource === 'external' && info.externalApkUrl) {
      const safeExternal = isValidExternalApkUrl(info.externalApkUrl);
      if (safeExternal) {
        res.redirect(302, safeExternal);
        return;
      }
    }
    res.status(404).json({
      error:
        'Android APK फ़ाइल अभी सर्वर पर अपलोड या लिंक नहीं की गई है। एडमिन पैनल के APK टैब में जाकर GitHub Release लिंक सेट करें।',
    });
  });

  app.post('/api/admin/apk-link', requireAdmin, (req: Request, res: Response) => {
    const rawUrl = typeof req.body?.apkDownloadUrl === 'string' ? req.body.apkDownloadUrl.trim() : '';
    const db = readDb();
    if (!rawUrl) {
      db.apkDownloadUrl = '';
      writeDb(db);
      const info = resolveApkInfo(db);
      res.json({
        ok: true,
        apkInfo: {
          apkAvailable: info.apkAvailable,
          apkSource: info.apkSource,
          apkDownloadUrl: info.apkDownloadUrl,
          externalApkUrl: info.externalApkUrl,
          fileName: info.fileName,
          fileSizeBytes: info.fileSizeBytes,
          updatedAt: info.updatedAt,
        },
      });
      return;
    }
    const validUrl = isValidExternalApkUrl(rawUrl);
    if (!validUrl) {
      res.status(400).json({
        error:
          'कृपया मान्य https:// APK डाउनलोड लिंक दर्ज करें (जैसे https://github.com/.../SYS-Electrical-Work.apk)।',
      });
      return;
    }
    db.apkDownloadUrl = validUrl;
    writeDb(db);
    const info = resolveApkInfo(db);
    res.json({
      ok: true,
      apkInfo: {
        apkAvailable: info.apkAvailable,
        apkSource: info.apkSource,
        apkDownloadUrl: info.apkDownloadUrl,
        externalApkUrl: info.externalApkUrl,
        fileName: info.fileName,
        fileSizeBytes: info.fileSizeBytes,
        updatedAt: info.updatedAt,
      },
    });
  });

  app.post(
    '/api/admin/apk-upload',
    requireAdmin,
    express.raw({
      type: ['application/vnd.android.package-archive', 'application/octet-stream'],
      limit: '65mb',
    }),
    (req: Request, res: Response) => {
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length < 1024) {
        res.status(400).json({error: 'कृपया एक मान्य .apk फ़ाइल चुनें।'});
        return;
      }
      if (buf.length > 65 * 1024 * 1024) {
        res.status(400).json({error: 'APK फ़ाइल का आकार 65MB से कम होना चाहिए।'});
        return;
      }
      // Verify ZIP/APK header (PK\x03\x04) and AndroidManifest.xml entry marker
      const isZipHeader =
        buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
      const hasAndroidManifest = buf.includes(Buffer.from('AndroidManifest.xml', 'utf8'));
      if (!isZipHeader || !hasAndroidManifest) {
        res.status(400).json({
          error: 'अमान्य APK फ़ाइल! कृपया केवल Android Studio या GitHub Actions से बनी .apk फ़ाइल अपलोड करें।',
        });
        return;
      }

      ensureDirectories();
      const targetPath = path.resolve(DATA_DIR, 'SYS-Electrical-Work.apk');
      if (!targetPath.startsWith(DATA_DIR + path.sep)) {
        res.status(400).json({error: 'अमान्य फ़ाइल पथ।'});
        return;
      }
      const tempPath = path.resolve(DATA_DIR, `apk.${process.pid}.${Date.now()}.tmp`);
      fs.writeFileSync(tempPath, buf);
      fs.renameSync(tempPath, targetPath);

      const db = readDb();
      const info = resolveApkInfo(db);
      res.status(201).json({
        ok: true,
        apkInfo: {
          apkAvailable: info.apkAvailable,
          apkSource: info.apkSource,
          apkDownloadUrl: info.apkDownloadUrl,
          externalApkUrl: info.externalApkUrl,
          fileName: info.fileName,
          fileSizeBytes: info.fileSizeBytes,
          updatedAt: info.updatedAt,
        },
      });
    }
  );

  app.delete('/api/admin/apk-file', requireAdmin, (_req: Request, res: Response) => {
    const uploadedPath = path.resolve(DATA_DIR, 'SYS-Electrical-Work.apk');
    if (uploadedPath.startsWith(DATA_DIR + path.sep) && fs.existsSync(uploadedPath)) {
      fs.unlinkSync(uploadedPath);
    }
    const db = readDb();
    const info = resolveApkInfo(db);
    res.json({
      ok: true,
      apkInfo: {
        apkAvailable: info.apkAvailable,
        apkSource: info.apkSource,
        apkDownloadUrl: info.apkDownloadUrl,
        externalApkUrl: info.externalApkUrl,
        fileName: info.fileName,
        fileSizeBytes: info.fileSizeBytes,
        updatedAt: info.updatedAt,
      },
    });
  });

  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    const db = readDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const adminConfigured = Boolean(envPasscode || db.adminConfig);
    const emergencyPhone =
      sanitizePhone((process.env.ADMIN_PHONE || '').trim()) ||
      db.adminConfig?.ownerPhone ||
      '9829000001';
    const apkInfo = resolveApkInfo(db);
    res.json({
      services: db.services.filter((s) => s.active),
      media: [...db.media].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      reviews: [...db.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      adminConfigured,
      adminEnvManaged: Boolean(envPasscode),
      ownerDisplayName: db.adminConfig?.ownerName || 'SYS Electrical Work (मालिक)',
      emergencyPhone,
      apkAvailable: apkInfo.apkAvailable,
      apkDownloadUrl: apkInfo.apkDownloadUrl,
      apkSource: apkInfo.apkSource,
    });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const session = extractSession(req);
    if (!session) {
      res.json({user: null});
      return;
    }
    const db = readDb();
    if (session.payload.role === 'admin') {
      res.json({
        user: {
          role: 'admin',
          id: session.payload.id,
          name: db.adminConfig?.ownerName || 'SYS Electrical Work (Owner)',
          ownerPhone: db.adminConfig?.ownerPhone || '',
        },
      });
      return;
    }
    const customer = db.customers.find((c) => c.id === session.payload.id);
    if (!customer) {
      res.json({user: null});
      return;
    }
    res.json({
      user: {
        role: 'customer',
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        defaultArea: customer.defaultArea,
        defaultAddress: customer.defaultAddress,
        defaultLocationLabel: customer.defaultLocationLabel,
        defaultLocationLat: customer.defaultLocationLat,
        defaultLocationLng: customer.defaultLocationLng,
      },
    });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    clearSessionCookie(res);
    res.json({ok: true});
  });

  // Customer OTP Send
  app.post('/api/auth/send-otp', (req: Request, res: Response) => {
    const phone = sanitizePhone(req.body?.phone);
    if (!phone) {
      res.status(400).json({error: 'कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।'});
      return;
    }
    const otp = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSecret(otp, salt);
    otpStore.set(phone, {
      phone,
      salt,
      hash,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });
    res.json({
      ok: true,
      message: 'OTP सफलतापूर्वक भेजा गया।',
      previewOtp: otp,
    });
  });

  // Customer OTP Verify
  app.post('/api/auth/verify-otp', (req: Request, res: Response) => {
    const phone = sanitizePhone(req.body?.phone);
    const otp = cleanText(req.body?.otp, 6);
    const name = cleanText(req.body?.name, 80);

    if (!phone) {
      res.status(400).json({error: 'मान्य मोबाइल नंबर दर्ज करें।'});
      return;
    }
    if (!/^\d{6}$/.test(otp)) {
      res.status(400).json({error: 'कृपया 6 अंकों का OTP दर्ज करें।'});
      return;
    }

    const entry = otpStore.get(phone);
    if (!entry) {
      res.status(400).json({error: 'OTP समाप्त हो गया है या भेजा नहीं गया है। कृपया पुनः OTP भेजें।'});
      return;
    }
    if (entry.expiresAt < Date.now()) {
      otpStore.delete(phone);
      res.status(400).json({error: 'OTP की समय-सीमा समाप्त हो गई है। कृपया नया OTP मांगें।'});
      return;
    }
    if (entry.attempts >= 5) {
      otpStore.delete(phone);
      res.status(429).json({error: 'बहुत अधिक गलत प्रयास। कृपया नया OTP प्राप्त करें।'});
      return;
    }

    const candidateHash = hashSecret(otp, entry.salt);
    if (!safeEqualHex(candidateHash, entry.hash)) {
      entry.attempts += 1;
      res.status(400).json({error: 'गलत OTP दर्ज किया गया है। कृपया जांच कर पुनः प्रयास करें।'});
      return;
    }

    otpStore.delete(phone);
    const db = readDb();
    let customer = db.customers.find((c) => c.phone === phone);
    if (!customer) {
      customer = {
        id: `cust-${crypto.randomUUID().slice(0, 8)}`,
        name: name || `ग्राहक (${phone.slice(-4)})`,
        phone,
        defaultArea: 'मालवीय नगर (Malviya Nagar)',
        defaultAddress: '',
        createdAt: new Date().toISOString(),
      };
      db.customers.push(customer);
      writeDb(db);
    } else if (name && name.length >= 2 && customer.name !== name) {
      customer.name = name;
      writeDb(db);
    }

    const payload: SessionPayload = {
      role: 'customer',
      id: customer.id,
      phone: customer.phone,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    };
    const token = signSession(payload);
    setSessionCookie(res, token);

    res.json({
      user: {
        role: 'customer',
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
        defaultArea: customer.defaultArea,
        defaultAddress: customer.defaultAddress,
      },
      token,
    });
  });

  // Single Owner Admin First-Run Claim (locked permanently once claimed or when ADMIN_PASSCODE is set)
  app.post('/api/admin/claim', (req: Request, res: Response) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      res.status(403).json({
        error: 'एडमिन पासकोड सर्वर एनवायरनमेंट द्वारा सेट है। कृपया एडमिन लॉगिन का उपयोग करें।',
      });
      return;
    }
    const db = readDb();
    if (db.adminConfig) {
      res.status(403).json({
        error: 'मालिक (Single Admin) का खाता पहले ही सक्रिय किया जा चुका है। दूसरा एडमिन खाता नहीं बनाया जा सकता।',
      });
      return;
    }

    const ownerName = cleanText(req.body?.ownerName, 80) || 'SYS Electrical Work (मालिक)';
    const ownerPhone = sanitizePhone(req.body?.ownerPhone);
    const passcode = cleanText(req.body?.passcode, 64);

    if (!ownerPhone) {
      res.status(400).json({error: 'कृपया मालिक का 10 अंकों का मोबाइल नंबर दर्ज करें।'});
      return;
    }
    if (passcode.length < 6) {
      res.status(400).json({error: 'सुरक्षा के लिए पासकोड कम से कम 6 अक्षरों/अंकों का रखें।'});
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashSecret(passcode, salt);
    db.adminConfig = {
      ownerId: 'owner-1',
      ownerName,
      ownerPhone,
      passcodeSalt: salt,
      passcodeHash: hash,
      claimedAt: new Date().toISOString(),
    };
    writeDb(db);

    const payload: SessionPayload = {
      role: 'admin',
      id: 'owner-1',
      phone: ownerPhone,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    };
    const token = signSession(payload);
    setSessionCookie(res, token);

    res.json({
      user: {
        role: 'admin',
        id: 'owner-1',
        name: ownerName,
        ownerPhone,
      },
      token,
    });
  });

  // Single Owner Admin Login (requires both Owner Mobile Number and Password)
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const ownerPhone = sanitizePhone(req.body?.ownerPhone);
    const passcode = cleanText(req.body?.passcode, 64);
    if (!ownerPhone) {
      res.status(400).json({error: 'कृपया मालिक का 10 अंकों का मोबाइल नंबर दर्ज करें।'});
      return;
    }
    if (!passcode) {
      res.status(400).json({error: 'कृपया मालिक का पासवर्ड दर्ज करें।'});
      return;
    }

    const db = readDb();
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    const envPhone = sanitizePhone((process.env.ADMIN_PHONE || '').trim());

    if (envPasscode) {
      const expectedPhone = envPhone || db.adminConfig?.ownerPhone || '';
      const phoneMatches = expectedPhone ? safeEqualText(ownerPhone, expectedPhone) : true;
      if (!phoneMatches || !safeEqualText(passcode, envPasscode)) {
        res.status(401).json({error: 'गलत मालिक मोबाइल नंबर या पासवर्ड।'});
        return;
      }
      const payload: SessionPayload = {
        role: 'admin',
        id: 'owner-1',
        phone: ownerPhone,
        exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
      };
      const token = signSession(payload);
      setSessionCookie(res, token);
      res.json({
        user: {
          role: 'admin',
          id: 'owner-1',
          name: db.adminConfig?.ownerName || 'SYS Electrical Work (मालिक)',
          ownerPhone,
        },
        token,
      });
      return;
    }

    if (!db.adminConfig) {
      res.status(400).json({error: 'पहले मालिक (Owner) का मोबाइल नंबर और पासवर्ड सेटअप करें।'});
      return;
    }

    const candidateHash = hashSecret(passcode, db.adminConfig.passcodeSalt);
    const phoneOk = safeEqualText(ownerPhone, db.adminConfig.ownerPhone);
    const passOk = safeEqualHex(candidateHash, db.adminConfig.passcodeHash);
    if (!phoneOk || !passOk) {
      res.status(401).json({error: 'गलत मालिक मोबाइल नंबर या पासवर्ड।'});
      return;
    }

    const payload: SessionPayload = {
      role: 'admin',
      id: db.adminConfig.ownerId,
      phone: db.adminConfig.ownerPhone,
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    };
    const token = signSession(payload);
    setSessionCookie(res, token);
    res.json({
      user: {
        role: 'admin',
        id: db.adminConfig.ownerId,
        name: db.adminConfig.ownerName,
        ownerPhone: db.adminConfig.ownerPhone,
      },
      token,
    });
  });

  // Admin Change Mobile & Password (owner only)
  app.post('/api/admin/change-passcode', requireAdmin, (req: Request, res: Response) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      res.status(400).json({
        error: 'पासवर्ड सर्वर Secrets (ADMIN_PASSCODE) द्वारा नियंत्रित है।',
      });
      return;
    }
    const currentPasscode = cleanText(req.body?.currentPasscode, 64);
    const newPasscode = cleanText(req.body?.newPasscode, 64);
    const rawNewPhone = req.body?.newOwnerPhone;
    const newOwnerPhone = rawNewPhone ? sanitizePhone(rawNewPhone) : null;

    if (rawNewPhone && !newOwnerPhone) {
      res.status(400).json({error: 'कृपया सही 10 अंकों का नया मोबाइल नंबर दर्ज करें।'});
      return;
    }
    if (newPasscode && newPasscode.length < 6) {
      res.status(400).json({error: 'नया पासवर्ड कम से कम 6 अक्षरों/अंकों का होना चाहिए।'});
      return;
    }
    if (!newPasscode && !newOwnerPhone) {
      res.status(400).json({error: 'कृपया नया मोबाइल नंबर या नया पासवर्ड दर्ज करें।'});
      return;
    }

    const db = readDb();
    if (!db.adminConfig) {
      res.status(400).json({error: 'एडमिन कॉन्फ़िगरेशन उपलब्ध नहीं है।'});
      return;
    }
    const currentHash = hashSecret(currentPasscode, db.adminConfig.passcodeSalt);
    if (!safeEqualHex(currentHash, db.adminConfig.passcodeHash)) {
      res.status(401).json({error: 'वर्तमान पासवर्ड गलत है।'});
      return;
    }
    if (newOwnerPhone) {
      db.adminConfig.ownerPhone = newOwnerPhone;
    }
    if (newPasscode) {
      const nextSalt = crypto.randomBytes(16).toString('hex');
      db.adminConfig.passcodeSalt = nextSalt;
      db.adminConfig.passcodeHash = hashSecret(newPasscode, nextSalt);
    }
    writeDb(db);
    res.json({ok: true});
  });

  // Customer: Create Booking
  app.post('/api/bookings', requireCustomer, (req: Request, res: Response) => {
    const session = res.locals.session as SessionPayload;
    const db = readDb();
    const customer = db.customers.find((c) => c.id === session.id);
    if (!customer) {
      res.status(401).json({error: 'ग्राहक प्रोफ़ाइल नहीं मिली।'});
      return;
    }

    const serviceId = cleanText(req.body?.serviceId, 64);
    const service = db.services.find((s) => s.id === serviceId && s.active);
    if (!service) {
      res.status(400).json({error: 'चयनित सेवा उपलब्ध नहीं है।'});
      return;
    }

    const customerName = cleanText(req.body?.customerName, 80) || customer.name;
    const area = cleanText(req.body?.area, 80);
    const address = cleanText(req.body?.address, 240);
    const landmark = cleanText(req.body?.landmark, 120);
    const locationLabel = cleanText(req.body?.locationLabel, 180);
    const rawLat = req.body?.locationLat;
    const rawLng = req.body?.locationLng;
    const locationLat =
      typeof rawLat === 'number' && Number.isFinite(rawLat) && rawLat >= -90 && rawLat <= 90
        ? Number(rawLat.toFixed(6))
        : undefined;
    const locationLng =
      typeof rawLng === 'number' && Number.isFinite(rawLng) && rawLng >= -180 && rawLng <= 180
        ? Number(rawLng.toFixed(6))
        : undefined;
    const date = cleanText(req.body?.date, 20);
    const timeSlot = cleanText(req.body?.timeSlot, 40);
    const notes = cleanText(req.body?.notes, 300);
    const termsAccepted = req.body?.termsAccepted === true;
    const visitingAdjusted = req.body?.visitingAdjusted !== false;

    if (!termsAccepted) {
      res.status(400).json({error: 'बुकिंग से पहले नियम एवं शर्तों को स्वीकार करना अनिवार्य है।'});
      return;
    }
    if (!area || !address || !date || !timeSlot) {
      res.status(400).json({error: 'कृपया जयपुर क्षेत्र, पूरा पता, तारीख और समय स्लॉट भरें।'});
      return;
    }

    const now = new Date().toISOString();
    const bookingNumber = `SYS-${String(1001 + db.bookings.length)}`;
    const booking: BookingRecord = {
      id: bookingNumber,
      customerId: customer.id,
      customerName,
      customerPhone: customer.phone,
      area,
      address,
      landmark,
      ...(locationLat !== undefined && locationLng !== undefined
        ? {locationLat, locationLng}
        : {}),
      ...(locationLabel ? {locationLabel} : {}),
      serviceId: service.id,
      serviceNameHi: service.nameHi,
      date,
      timeSlot,
      notes,
      visitingCharge: VISITING_CHARGE,
      serviceAmount: service.price,
      visitingAdjusted,
      finalPayable: computeFinalPayable(service.price, visitingAdjusted),
      termsAccepted: true,
      termsAcceptedAt: now,
      status: 'pending',
      paymentStatus: 'unpaid',
      paymentMethod: 'pending',
      recoveryStage: 'none',
      recoveryNotes: '',
      warrantyDays: parseWarrantyDays(service.warrantyHi),
      warrantyHi: service.warrantyHi,
      warrantyClaims: [],
      createdAt: now,
      updatedAt: now,
    };

    customer.name = customerName;
    customer.defaultArea = area;
    customer.defaultAddress = address;
    if (locationLabel) {
      customer.defaultLocationLabel = locationLabel;
    }
    if (locationLat !== undefined && locationLng !== undefined) {
      customer.defaultLocationLat = locationLat;
      customer.defaultLocationLng = locationLng;
    }

    db.bookings.unshift(booking);
    writeDb(db);

    res.status(201).json({booking});
  });

  // Customer: List own bookings
  app.get('/api/bookings/mine', requireCustomer, (req: Request, res: Response) => {
    const session = res.locals.session as SessionPayload;
    const db = readDb();
    const bookings = db.bookings.filter((b) => b.customerId === session.id);
    res.json({bookings});
  });

  // Customer: Pay own booking bill (UPI/Cash/Card confirmation)
  app.post('/api/bookings/:id/pay', requireCustomer, (req: Request, res: Response) => {
    const session = res.locals.session as SessionPayload;
    const bookingId = cleanText(req.params.id, 40);
    const method = req.body?.paymentMethod;
    if (method !== 'upi' && method !== 'cash' && method !== 'card') {
      res.status(400).json({error: 'मान्य भुगतान माध्यम (UPI / Cash / Card) चुनें।'});
      return;
    }
    const db = readDb();
    const booking = db.bookings.find((b) => b.id === bookingId && b.customerId === session.id);
    if (!booking) {
      res.status(404).json({error: 'बुकिंग रिकॉर्ड नहीं मिला।'});
      return;
    }
    if (booking.status === 'cancelled') {
      res.status(400).json({error: 'रद्द की गई बुकिंग का भुगतान नहीं किया जा सकता।'});
      return;
    }

    const now = new Date().toISOString();
    booking.paymentMethod = method;
    if (method === 'upi' || method === 'card') {
      booking.paymentStatus = 'paid';
      booking.paidAt = now;
      booking.recoveryStage = 'none';
    }
    booking.updatedAt = now;
    writeDb(db);
    res.json({booking});
  });

  // Customer: Request Service Warranty / Repair Guarantee Re-Visit
  app.post('/api/bookings/:id/warranty-claim', requireCustomer, (req: Request, res: Response) => {
    const session = res.locals.session as SessionPayload;
    const bookingId = cleanText(req.params.id, 40);
    const issueHi = cleanText(req.body?.issueHi, 400);

    if (issueHi.length < 5) {
      res.status(400).json({error: 'कृपया समस्या का संक्षिप्त विवरण (कम से कम 5 अक्षर) लिखें।'});
      return;
    }

    const db = readDb();
    const booking = db.bookings.find((b) => b.id === bookingId && b.customerId === session.id);
    if (!booking) {
      res.status(404).json({error: 'बुकिंग रिकॉर्ड नहीं मिला।'});
      return;
    }
    if (booking.status !== 'completed') {
      res.status(400).json({
        error: 'वारंटी क्लेम केवल पूर्ण (Completed) सेवाओं पर ही लागू होता है।',
      });
      return;
    }

    const warrantyDays =
      typeof booking.warrantyDays === 'number' && Number.isFinite(booking.warrantyDays)
        ? Math.max(0, Math.round(booking.warrantyDays))
        : 30;
    const startIso = booking.completedAt || booking.updatedAt || booking.createdAt;
    const expiresIso = booking.warrantyExpiresAt || computeWarrantyExpiry(startIso, warrantyDays);
    if (warrantyDays <= 0 || !expiresIso || Date.now() > Date.parse(expiresIso)) {
      res.status(400).json({error: 'इस बुकिंग की सेवा वारंटी अवधि समाप्त हो चुकी है।'});
      return;
    }

    const existingClaims = Array.isArray(booking.warrantyClaims) ? booking.warrantyClaims : [];
    if (existingClaims.some((c) => c.status === 'requested')) {
      res.status(400).json({
        error: 'इस बुकिंग के लिए आपका एक वारंटी अनुरोध पहले से जांच में है।',
      });
      return;
    }

    const now = new Date().toISOString();
    booking.warrantyDays = warrantyDays;
    booking.completedAt = startIso;
    booking.warrantyExpiresAt = expiresIso;
    const claim: WarrantyClaimRecord = {
      id: `wcl-${crypto.randomUUID().slice(0, 6)}`,
      issueHi,
      status: 'requested',
      adminNoteHi: '',
      createdAt: now,
      updatedAt: now,
    };
    booking.warrantyClaims = [claim, ...existingClaims];
    booking.updatedAt = now;
    writeDb(db);
    res.status(201).json({booking});
  });

  // Customer: Submit Review
  app.post('/api/reviews', requireCustomer, (req: Request, res: Response) => {
    const session = res.locals.session as SessionPayload;
    const db = readDb();
    const customer = db.customers.find((c) => c.id === session.id);
    if (!customer) {
      res.status(401).json({error: 'ग्राहक प्रोफ़ाइल नहीं मिली।'});
      return;
    }

    const rating = Number(req.body?.rating);
    const commentHi = cleanText(req.body?.commentHi, 500);
    const serviceNameHi = cleanText(req.body?.serviceNameHi, 120) || 'इलेक्ट्रिकल सेवा';
    const bookingId = cleanText(req.body?.bookingId, 40) || undefined;

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({error: 'कृपया 1 से 5 के बीच स्टार रेटिंग दें।'});
      return;
    }
    if (commentHi.length < 4) {
      res.status(400).json({error: 'कृपया कम से कम कुछ शब्दों में अपनी समीक्षा लिखें।'});
      return;
    }

    const review: ReviewRecord = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      customerId: customer.id,
      customerName: customer.name,
      customerPhoneMasked: maskPhone(customer.phone),
      bookingId,
      serviceNameHi,
      rating,
      commentHi,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    writeDb(db);
    res.status(201).json({review});
  });

  // Customer: Complaints (List mine + Create)
  app.get('/api/complaints/mine', requireCustomer, (req: Request, res: Response) => {
    const session = res.locals.session as SessionPayload;
    const db = readDb();
    const complaints = db.complaints.filter((c) => c.customerId === session.id);
    res.json({complaints});
  });

  app.post('/api/complaints', requireCustomer, (req: Request, res: Response) => {
    const session = res.locals.session as SessionPayload;
    const db = readDb();
    const customer = db.customers.find((c) => c.id === session.id);
    if (!customer) {
      res.status(401).json({error: 'ग्राहक प्रोफ़ाइल नहीं मिली।'});
      return;
    }
    const subjectHi = cleanText(req.body?.subjectHi, 120);
    const descriptionHi = cleanText(req.body?.descriptionHi, 600);
    const bookingId = cleanText(req.body?.bookingId, 40) || undefined;

    if (subjectHi.length < 3 || descriptionHi.length < 6) {
      res.status(400).json({error: 'कृपया शिकायत का विषय और विवरण सही से भरें।'});
      return;
    }
    const now = new Date().toISOString();
    const complaint: ComplaintRecord = {
      id: `cmp-${String(101 + db.complaints.length)}`,
      customerId: customer.id,
      customerName: customer.name,
      customerPhone: customer.phone,
      bookingId,
      subjectHi,
      descriptionHi,
      status: 'open',
      adminResponseHi: '',
      createdAt: now,
      updatedAt: now,
    };
    db.complaints.unshift(complaint);
    writeDb(db);
    res.status(201).json({complaint});
  });

  // ADMIN: Full Dashboard
  app.get('/api/admin/dashboard', requireAdmin, (_req: Request, res: Response) => {
    const db = readDb();
    const customerSummaries = db.customers.map((c) => {
      const custBookings = db.bookings.filter((b) => b.customerId === c.id);
      const totalSpent = custBookings
        .filter((b) => b.paymentStatus === 'paid')
        .reduce((acc, b) => acc + b.finalPayable, 0);
      const pendingDue = custBookings
        .filter((b) => b.status !== 'cancelled' && b.paymentStatus !== 'paid')
        .reduce((acc, b) => acc + b.finalPayable, 0);
      return {
        ...c,
        bookingCount: custBookings.length,
        totalSpent,
        pendingDue,
      };
    });

    res.json({
      services: db.services,
      bookings: db.bookings,
      customers: customerSummaries,
      complaints: db.complaints,
      media: [...db.media].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
      reviews: [...db.reviews].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    });
  });

  // ADMIN: Update Booking, Billing, Payment & Recovery Stage
  app.patch('/api/admin/bookings/:id', requireAdmin, (req: Request, res: Response) => {
    const bookingId = cleanText(req.params.id, 40);
    const db = readDb();
    const booking = db.bookings.find((b) => b.id === bookingId);
    if (!booking) {
      res.status(404).json({error: 'बुकिंग नहीं मिली।'});
      return;
    }

    const validStatuses = ['pending', 'confirmed', 'in_progress', 'completed', 'cancelled'];
    const validPayStatuses = ['unpaid', 'paid', 'overdue', 'notice_sent'];
    const validMethods = ['pending', 'upi', 'cash', 'card'];
    const validRecovery = ['none', 'friendly_reminder', 'formal_notice', 'legal_notice'];

    const prevStatus = booking.status;
    if (typeof req.body?.status === 'string' && validStatuses.includes(req.body.status)) {
      booking.status = req.body.status;
    }
    if (typeof req.body?.serviceAmount === 'number' && req.body.serviceAmount >= 0) {
      booking.serviceAmount = Math.round(req.body.serviceAmount);
    }
    if (typeof req.body?.visitingAdjusted === 'boolean') {
      booking.visitingAdjusted = req.body.visitingAdjusted;
    }
    booking.finalPayable = computeFinalPayable(booking.serviceAmount, booking.visitingAdjusted);

    if (typeof req.body?.warrantyDays === 'number' && Number.isFinite(req.body.warrantyDays)) {
      booking.warrantyDays = Math.min(365, Math.max(0, Math.round(req.body.warrantyDays)));
    } else if (typeof booking.warrantyDays !== 'number') {
      booking.warrantyDays = 30;
    }

    if (booking.status === 'completed') {
      if (!booking.completedAt || prevStatus !== 'completed') {
        booking.completedAt = booking.completedAt || new Date().toISOString();
      }
      booking.warrantyExpiresAt = computeWarrantyExpiry(booking.completedAt, booking.warrantyDays);
    } else if (booking.status === 'cancelled') {
      booking.warrantyExpiresAt = undefined;
    }

    if (
      typeof req.body?.paymentStatus === 'string' &&
      validPayStatuses.includes(req.body.paymentStatus)
    ) {
      booking.paymentStatus = req.body.paymentStatus;
      if (booking.paymentStatus === 'paid' && !booking.paidAt) {
        booking.paidAt = new Date().toISOString();
      }
      if (booking.paymentStatus === 'paid') {
        booking.recoveryStage = 'none';
      }
    }
    if (
      typeof req.body?.paymentMethod === 'string' &&
      validMethods.includes(req.body.paymentMethod)
    ) {
      booking.paymentMethod = req.body.paymentMethod;
    }
    if (
      typeof req.body?.recoveryStage === 'string' &&
      validRecovery.includes(req.body.recoveryStage)
    ) {
      booking.recoveryStage = req.body.recoveryStage;
      if (booking.recoveryStage !== 'none' && booking.paymentStatus === 'unpaid') {
        booking.paymentStatus =
          booking.recoveryStage === 'legal_notice' ? 'notice_sent' : 'overdue';
      }
    }
    if (typeof req.body?.recoveryNotes === 'string') {
      booking.recoveryNotes = cleanText(req.body.recoveryNotes, 300);
    }
    booking.updatedAt = new Date().toISOString();
    writeDb(db);
    res.json({booking});
  });

  // ADMIN: Update Customer Warranty / Guarantee Claim
  app.patch(
    '/api/admin/bookings/:id/warranty-claim/:claimId',
    requireAdmin,
    (req: Request, res: Response) => {
      const bookingId = cleanText(req.params.id, 40);
      const claimId = cleanText(req.params.claimId, 40);
      const db = readDb();
      const booking = db.bookings.find((b) => b.id === bookingId);
      if (!booking || !Array.isArray(booking.warrantyClaims)) {
        res.status(404).json({error: 'बुकिंग या वारंटी क्लेम नहीं मिला।'});
        return;
      }
      const claim = booking.warrantyClaims.find((c) => c.id === claimId);
      if (!claim) {
        res.status(404).json({error: 'वारंटी क्लेम नहीं मिला।'});
        return;
      }
      const validClaimStatuses = ['requested', 'approved', 'resolved'];
      if (typeof req.body?.status === 'string' && validClaimStatuses.includes(req.body.status)) {
        claim.status = req.body.status;
      }
      if (typeof req.body?.adminNoteHi === 'string') {
        claim.adminNoteHi = cleanText(req.body.adminNoteHi, 300);
      }
      const now = new Date().toISOString();
      claim.updatedAt = now;
      booking.updatedAt = now;
      writeDb(db);
      res.json({booking});
    }
  );

  // ADMIN: Services CRUD
  app.post('/api/admin/services', requireAdmin, (req: Request, res: Response) => {
    const nameHi = cleanText(req.body?.nameHi, 120);
    const categoryHi = cleanText(req.body?.categoryHi, 60) || 'इलेक्ट्रिकल सेवा';
    const price = Number(req.body?.price);
    const durationHi = cleanText(req.body?.durationHi, 40) || '45 मिनट';
    const descriptionHi = cleanText(req.body?.descriptionHi, 300);
    const warrantyHi = cleanText(req.body?.warrantyHi, 60) || '30 दिन की वारंटी';
    const popular = req.body?.popular === true;

    if (nameHi.length < 3 || !Number.isFinite(price) || price < 99) {
      res.status(400).json({error: 'कृपया सेवा का नाम और न्यूनतम ₹99 कीमत दर्ज करें।'});
      return;
    }

    const db = readDb();
    const service: ServiceRecord = {
      id: `srv-${crypto.randomUUID().slice(0, 8)}`,
      nameHi,
      categoryHi,
      price: Math.round(price),
      durationHi,
      descriptionHi: descriptionHi || 'कुशल इलेक्ट्रिशियन द्वारा सुरक्षित व मानक कार्य।',
      warrantyHi,
      popular,
      active: true,
      iconKey: 'zap',
    };
    db.services.push(service);
    writeDb(db);
    res.status(201).json({service});
  });

  app.patch('/api/admin/services/:id', requireAdmin, (req: Request, res: Response) => {
    const id = cleanText(req.params.id, 64);
    const db = readDb();
    const service = db.services.find((s) => s.id === id);
    if (!service) {
      res.status(404).json({error: 'सेवा नहीं मिली।'});
      return;
    }
    if (typeof req.body?.nameHi === 'string' && req.body.nameHi.trim().length >= 3) {
      service.nameHi = cleanText(req.body.nameHi, 120);
    }
    if (typeof req.body?.categoryHi === 'string' && req.body.categoryHi.trim()) {
      service.categoryHi = cleanText(req.body.categoryHi, 60);
    }
    if (typeof req.body?.price === 'number' && req.body.price >= 99) {
      service.price = Math.round(req.body.price);
    }
    if (typeof req.body?.durationHi === 'string' && req.body.durationHi.trim()) {
      service.durationHi = cleanText(req.body.durationHi, 40);
    }
    if (typeof req.body?.descriptionHi === 'string') {
      service.descriptionHi = cleanText(req.body.descriptionHi, 300);
    }
    if (typeof req.body?.active === 'boolean') {
      service.active = req.body.active;
    }
    if (typeof req.body?.popular === 'boolean') {
      service.popular = req.body.popular;
    }
    writeDb(db);
    res.json({service});
  });

  app.delete('/api/admin/services/:id', requireAdmin, (req: Request, res: Response) => {
    const id = cleanText(req.params.id, 64);
    const db = readDb();
    const before = db.services.length;
    db.services = db.services.filter((s) => s.id !== id);
    if (db.services.length === before) {
      res.status(404).json({error: 'सेवा नहीं मिली।'});
      return;
    }
    const deleted = new Set(db.deletedSeedServiceIds || []);
    deleted.add(id);
    db.deletedSeedServiceIds = Array.from(deleted);
    writeDb(db);
    res.json({ok: true});
  });

  // ADMIN: Upload Work Photos / Videos anytime
  app.post('/api/admin/media', requireAdmin, (req: Request, res: Response) => {
    const titleHi = cleanText(req.body?.titleHi, 120);
    const descriptionHi = cleanText(req.body?.descriptionHi, 300);
    const area = cleanText(req.body?.area, 80) || 'जयपुर (Jaipur)';
    const categoryHi = cleanText(req.body?.categoryHi, 60) || 'इलेक्ट्रिकल कार्य';
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';

    if (titleHi.length < 3) {
      res.status(400).json({error: 'कृपया कार्य का शीर्षक लिखें।'});
      return;
    }

    const match = dataUrl.match(
      /^data:(image\/(?:jpeg|jpg|png|webp)|video\/(?:mp4|webm|quicktime));base64,([A-Za-z0-9+/=]+)$/
    );
    if (!match) {
      res.status(400).json({
        error: 'केवल JPG, PNG, WebP फोटो या MP4/WebM/MOV वीडियो ही अपलोड किए जा सकते हैं।',
      });
      return;
    }

    const mime = match[1];
    const b64 = match[2];
    const buffer = Buffer.from(b64, 'base64');
    if (buffer.length > 18 * 1024 * 1024) {
      res.status(400).json({error: 'फ़ाइल का आकार 18MB से कम होना चाहिए।'});
      return;
    }

    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mov',
    };
    const ext = extMap[mime] || 'bin';
    const filename = `${crypto.randomUUID()}.${ext}`;
    const targetPath = path.resolve(UPLOADS_DIR, filename);
    if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
      res.status(400).json({error: 'अमान्य फ़ाइल पथ।'});
      return;
    }
    fs.writeFileSync(targetPath, buffer);

    const mediaType: 'image' | 'video' = mime.startsWith('video/') ? 'video' : 'image';
    const db = readDb();
    const record: WorkMediaRecord = {
      id: `med-${crypto.randomUUID().slice(0, 8)}`,
      titleHi,
      descriptionHi: descriptionHi || 'SYS Electrical Work द्वारा जयपुर में पूर्ण किया गया कार्य।',
      area,
      categoryHi,
      mediaType,
      url: `/uploads/${filename}`,
      createdAt: new Date().toISOString(),
    };
    db.media.unshift(record);
    writeDb(db);
    res.status(201).json({media: record});
  });

  app.delete('/api/admin/media/:id', requireAdmin, (req: Request, res: Response) => {
    const id = cleanText(req.params.id, 64);
    const db = readDb();
    const target = db.media.find((m) => m.id === id);
    if (!target) {
      res.status(404).json({error: 'मीडिया आइटम नहीं मिला।'});
      return;
    }
    db.media = db.media.filter((m) => m.id !== id);
    writeDb(db);

    if (target.url.startsWith('/uploads/')) {
      const filename = target.url.slice('/uploads/'.length);
      const resolved = path.resolve(UPLOADS_DIR, filename);
      if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
        try {
          fs.unlinkSync(resolved);
        } catch {
          // ignore cleanup failure
        }
      }
    }
    res.json({ok: true});
  });

  // ADMIN: Manage Complaints
  app.patch('/api/admin/complaints/:id', requireAdmin, (req: Request, res: Response) => {
    const id = cleanText(req.params.id, 40);
    const db = readDb();
    const complaint = db.complaints.find((c) => c.id === id);
    if (!complaint) {
      res.status(404).json({error: 'शिकायत नहीं मिली।'});
      return;
    }
    const valid = ['open', 'investigating', 'resolved'];
    if (typeof req.body?.status === 'string' && valid.includes(req.body.status)) {
      complaint.status = req.body.status;
    }
    if (typeof req.body?.adminResponseHi === 'string') {
      complaint.adminResponseHi = cleanText(req.body.adminResponseHi, 400);
    }
    complaint.updatedAt = new Date().toISOString();
    writeDb(db);
    res.json({complaint});
  });

  // ADMIN: Reply to or remove Review
  app.patch('/api/admin/reviews/:id', requireAdmin, (req: Request, res: Response) => {
    const id = cleanText(req.params.id, 40);
    const db = readDb();
    const review = db.reviews.find((r) => r.id === id);
    if (!review) {
      res.status(404).json({error: 'समीक्षा नहीं मिली।'});
      return;
    }
    if (typeof req.body?.adminReplyHi === 'string') {
      review.adminReplyHi = cleanText(req.body.adminReplyHi, 300);
    }
    writeDb(db);
    res.json({review});
  });

  app.delete('/api/admin/reviews/:id', requireAdmin, (req: Request, res: Response) => {
    const id = cleanText(req.params.id, 40);
    const db = readDb();
    db.reviews = db.reviews.filter((r) => r.id !== id);
    writeDb(db);
    res.json({ok: true});
  });

  // Vite dev middleware or static dist serving
  if (process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(DIST_DIR, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SYS Electrical Work server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
