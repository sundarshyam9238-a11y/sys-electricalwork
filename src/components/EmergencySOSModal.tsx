import {AlertTriangle, PhoneCall, ShieldAlert, Wrench, X} from 'lucide-react';

interface EmergencySOSModalProps {
  open: boolean;
  emergencyPhone: string;
  selectedArea: string;
  onClose: () => void;
  onBookFaultService: () => void;
}

export function EmergencySOSModal({
  open,
  emergencyPhone,
  selectedArea,
  onClose,
  onBookFaultService,
}: EmergencySOSModalProps) {
  if (!open) {
    return null;
  }

  const formattedPhone = emergencyPhone || '9829000001';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 backdrop-blur-sm md:items-center md:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Emergency SOS Electrician"
    >
      <div className="w-full max-w-md rounded-t-3xl border border-red-500/40 bg-[#0F1F38] p-6 text-slate-100 shadow-2xl md:rounded-3xl">
        <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-slate-600 md:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-500/40 bg-red-950/60 text-red-400">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-bold text-red-400">
                शॉर्ट सर्किट / इमरजेंसी सहायता
              </div>
              <h2 className="text-lg font-bold text-white">Emergency SOS Electrician</h2>
            </div>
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

        <div className="mt-4 rounded-2xl border border-slate-800 bg-[#091426] p-4">
          <div className="text-xs text-slate-400">चयनित क्षेत्र · जयपुर</div>
          <div className="mt-0.5 text-sm font-bold text-white">{selectedArea}</div>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            मेन स्विच जलने, स्पार्किंग, शॉर्ट सर्किट या अचानक बिजली फॉल्ट पर तुरंत कॉल करें।
            विजिटिंग चार्ज ₹199 सेवा लेने पर अंतिम बिल में समायोजित होगा।
          </p>
        </div>

        <div className="mt-4 space-y-2 rounded-2xl border border-amber-400/25 bg-[#091426]/70 p-4 text-xs text-slate-200">
          <div className="flex items-center gap-2 font-bold text-yellow-400">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>इलेक्ट्रिशियन के आने तक तुरंत सुरक्षा कदम</span>
          </div>
          <p>1. मेन MCB / आइसोलेटर स्विच तुरंत बंद (OFF) कर दें।</p>
          <p>2. गीले हाथों या नंगे पैर से किसी भी स्विच या तार को न छुएं।</p>
          <p>3. धुआं या स्पार्किंग वाले उपकरण का प्लग सुरक्षित दूरी से बंद करें।</p>
        </div>

        <div className="mt-5 space-y-3">
          <a
            href={`tel:+91${formattedPhone}`}
            className="flex w-full min-h-[52px] items-center justify-center gap-2.5 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-red-500 active:scale-[0.99]"
          >
            <PhoneCall className="h-5 w-5" />
            <span>तुरंत कॉल करें · +91 {formattedPhone}</span>
          </a>

          <button
            type="button"
            onClick={() => {
              onClose();
              onBookFaultService();
            }}
            className="flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl border border-yellow-400/50 bg-yellow-400/10 px-5 py-3 text-xs font-bold text-yellow-300 transition hover:bg-yellow-400/20"
          >
            <Wrench className="h-4 w-4" />
            <span>शॉर्ट सर्किट / इमरजेंसी बुकिंग फॉर्म खोलें</span>
          </button>
        </div>
      </div>
    </div>
  );
}
