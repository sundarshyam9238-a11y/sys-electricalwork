import {
  Calculator,
  CheckCircle2,
  MessageCircle,
  Minus,
  Plus,
  RotateCcw,
  Wrench,
  Zap,
} from 'lucide-react';
import {useMemo, useState} from 'react';
import {VISITING_CHARGE} from '../constants/jaipurData';
import {buildWhatsAppShareUrl} from '../lib/whatsapp';
import type {ServiceItem} from '../types';

type CalcMode = 'wiring' | 'repair';
type WiringType = 'open' | 'concealed' | 'rewire';

interface CostCalculatorProps {
  services: ServiceItem[];
  selectedArea: string;
  ownerWhatsappPhone?: string;
  onBookWithEstimate: (service: ServiceItem, estimateNotes: string) => void;
}

const WIRING_RATE_PER_POINT: Record<WiringType, {label: string; rate: number}> = {
  open: {label: 'ओपन केसिंग / कंड्यूट', rate: 220},
  concealed: {label: 'अंडरग्राउंड कंसील्ड वायरिंग', rate: 320},
  rewire: {label: 'पुरानी री-वायरिंग', rate: 280},
};

function CounterRow({
  label,
  unitPriceLabel,
  value,
  max = 50,
  onChange,
}: {
  label: string;
  unitPriceLabel: string;
  value: number;
  max?: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-[#091426] px-3.5 py-2.5">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-white">{label}</div>
        <div className="font-mono text-[11px] text-slate-400">{unitPriceLabel}</div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onChange(Math.max(0, value - 1))}
          disabled={value <= 0}
          aria-label={`${label} कम करें`}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-[#0F1F38] text-slate-200 hover:border-yellow-400/50 disabled:opacity-40"
        >
          <Minus className="h-4 w-4" />
        </button>
        <span className="w-7 text-center font-mono text-sm font-bold text-yellow-400">
          {value}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + 1))}
          disabled={value >= max}
          aria-label={`${label} बढ़ाएं`}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-700 bg-[#0F1F38] text-slate-200 hover:border-yellow-400/50 disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function CostCalculator({
  services,
  selectedArea,
  ownerWhatsappPhone,
  onBookWithEstimate,
}: CostCalculatorProps) {
  const [expanded, setExpanded] = useState(true);
  const [mode, setMode] = useState<CalcMode>('wiring');

  // Wiring mode state
  const [wiringType, setWiringType] = useState<WiringType>('concealed');
  const [lightFanPoints, setLightFanPoints] = useState(4);
  const [heavyPoints, setHeavyPoints] = useState(1);
  const [switchboards, setSwitchboards] = useState(2);
  const [mcbPanels, setMcbPanels] = useState(1);

  // Repair & appliance mode state
  const [faultCount, setFaultCount] = useState(1);
  const [fanLightCount, setFanLightCount] = useState(2);
  const [acSocketCount, setAcSocketCount] = useState(0);
  const [geyserKitchenCount, setGeyserKitchenCount] = useState(0);
  const [motorPumpCount, setMotorPumpCount] = useState(0);
  const [inverterCount, setInverterCount] = useState(0);
  const [threePhaseEvCount, setThreePhaseEvCount] = useState(0);
  const [earthingCount, setEarthingCount] = useState(0);

  // Common options
  const [includeMaterials, setIncludeMaterials] = useState(false);
  const [urgentVisit, setUrgentVisit] = useState(false);

  const handleReset = () => {
    setWiringType('concealed');
    setLightFanPoints(4);
    setHeavyPoints(1);
    setSwitchboards(2);
    setMcbPanels(1);
    setFaultCount(1);
    setFanLightCount(2);
    setAcSocketCount(0);
    setGeyserKitchenCount(0);
    setMotorPumpCount(0);
    setInverterCount(0);
    setThreePhaseEvCount(0);
    setEarthingCount(0);
    setIncludeMaterials(false);
    setUrgentVisit(false);
  };

  const estimate = useMemo(() => {
    let laborTotal = 0;
    const summaryParts: string[] = [];

    if (mode === 'wiring') {
      const pointRate = WIRING_RATE_PER_POINT[wiringType].rate;
      const pointCost = lightFanPoints * pointRate;
      const heavyCost = heavyPoints * 380;
      const boardCost = switchboards * 299;
      const panelCost = mcbPanels * 499;
      laborTotal = pointCost + heavyCost + boardCost + panelCost;

      summaryParts.push(`वायरिंग: ${WIRING_RATE_PER_POINT[wiringType].label}`);
      if (lightFanPoints > 0) {
        summaryParts.push(`लाइट/फैन पॉइंट: ${lightFanPoints}`);
      }
      if (heavyPoints > 0) {
        summaryParts.push(`16A हैवी पावर पॉइंट: ${heavyPoints}`);
      }
      if (switchboards > 0) {
        summaryParts.push(`स्विचबोर्ड: ${switchboards}`);
      }
      if (mcbPanels > 0) {
        summaryParts.push(`MCB पैनल: ${mcbPanels}`);
      }
    } else {
      const fCost = faultCount * 399;
      const flCost = fanLightCount * 349;
      const acCost = acSocketCount * 549;
      const gkCost = geyserKitchenCount * 449;
      const mpCost = motorPumpCount * 599;
      const invCost = inverterCount * 699;
      const evCost = threePhaseEvCount * 899;
      const earthCost = earthingCount * 1899;
      laborTotal = fCost + flCost + acCost + gkCost + mpCost + invCost + evCost + earthCost;

      if (faultCount > 0) {
        summaryParts.push(`शॉर्ट सर्किट/फॉल्ट जांच: ${faultCount}`);
      }
      if (fanLightCount > 0) {
        summaryParts.push(`फैन/लाइट/झूमर फिटिंग: ${fanLightCount}`);
      }
      if (acSocketCount > 0) {
        summaryParts.push(`AC पावर पॉइंट: ${acSocketCount}`);
      }
      if (geyserKitchenCount > 0) {
        summaryParts.push(`गीजर/चिमनी पॉइंट: ${geyserKitchenCount}`);
      }
      if (motorPumpCount > 0) {
        summaryParts.push(`सबमर्सिबल मोटर/स्टार्टर: ${motorPumpCount}`);
      }
      if (inverterCount > 0) {
        summaryParts.push(`इनवर्टर सेटअप: ${inverterCount}`);
      }
      if (threePhaseEvCount > 0) {
        summaryParts.push(`3-फेज चेंजओवर/EV चार्जर: ${threePhaseEvCount}`);
      }
      if (earthingCount > 0) {
        summaryParts.push(`कॉपर अर्थिंग: ${earthingCount}`);
      }
    }

    const materialEstimate = includeMaterials && laborTotal > 0 ? Math.round(laborTotal * 0.6) : 0;
    const priorityFee = urgentVisit && laborTotal > 0 ? 150 : 0;
    const subtotal = laborTotal + materialEstimate + priorityFee;
    const hasSelection = laborTotal > 0;
    const finalPayable = hasSelection ? subtotal : VISITING_CHARGE;

    return {
      laborTotal,
      materialEstimate,
      priorityFee,
      finalPayable,
      hasSelection,
      summaryParts,
    };
  }, [
    mode,
    wiringType,
    lightFanPoints,
    heavyPoints,
    switchboards,
    mcbPanels,
    faultCount,
    fanLightCount,
    acSocketCount,
    geyserKitchenCount,
    motorPumpCount,
    inverterCount,
    threePhaseEvCount,
    earthingCount,
    includeMaterials,
    urgentVisit,
  ]);

  const pickTargetService = (): ServiceItem | undefined => {
    if (services.length === 0) {
      return undefined;
    }
    if (mode === 'wiring') {
      return (
        services.find((s) => s.id === 'srv-house-wiring') ||
        services.find((s) => s.id === 'srv-mcb-panel') ||
        services[0]
      );
    }
    if (earthingCount > 0) {
      return services.find((s) => s.id === 'srv-earthing') || services[0];
    }
    if (threePhaseEvCount > 0) {
      return (
        services.find((s) => s.id === 'srv-ev-charger') ||
        services.find((s) => s.id === 'srv-changeover-3phase') ||
        services[0]
      );
    }
    if (motorPumpCount > 0) {
      return services.find((s) => s.id === 'srv-submersible-motor') || services[0];
    }
    if (inverterCount > 0) {
      return services.find((s) => s.id === 'srv-inverter-setup') || services[0];
    }
    if (geyserKitchenCount > 0) {
      return services.find((s) => s.id === 'srv-geyser-wiring') || services[0];
    }
    if (acSocketCount > 0) {
      return services.find((s) => s.id === 'srv-ac-point') || services[0];
    }
    if (faultCount > 0) {
      return services.find((s) => s.id === 'srv-fault-repair') || services[0];
    }
    return services.find((s) => s.id === 'srv-fan-light') || services[0];
  };

  const buildEstimateNote = () => {
    const itemsText = estimate.summaryParts.length
      ? estimate.summaryParts.join(', ')
      : 'सामान्य जांच';
    return `[लागत कैलकुलेटर अनुमान] ${itemsText} · ${
      includeMaterials ? 'अनुमानित सामग्री सहित' : 'केवल श्रम शुल्क'
    }${urgentVisit ? ' · प्राथमिकता (Urgent) विजिट' : ''} · कुल अनुमान: ₹${estimate.finalPayable}`;
  };

  const buildWhatsappEstimateText = () => {
    return [
      '*SYS Electrical Work · त्वरित लागत अनुमान*',
      `क्षेत्र: ${selectedArea}`,
      `मोड: ${mode === 'wiring' ? 'होम वायरिंग व पॉइंट्स' : 'रिपेयर व उपकरण फिटिंग'}`,
      ...estimate.summaryParts.map((p) => `• ${p}`),
      `श्रम शुल्क: ₹${estimate.laborTotal}`,
      ...(estimate.materialEstimate > 0
        ? [`अनुमानित सामग्री: ₹${estimate.materialEstimate}`]
        : ['सामग्री: ग्राहक द्वारा स्वयं']),
      ...(estimate.priorityFee > 0 ? [`प्राथमिकता विजिट: ₹${estimate.priorityFee}`] : []),
      `विजिटिंग शुल्क: +₹${VISITING_CHARGE} (सेवा लेने पर -₹${VISITING_CHARGE} समायोजित)`,
      `*अनुमानित कुल राशि: ₹${estimate.finalPayable}*`,
      'कृपया बुकिंग और सटीक साइट जांच की पुष्टि करें।',
    ].join('\n');
  };

  const targetService = pickTargetService();

  return (
    <section
      aria-label="इलेक्ट्रिकल वायरिंग व रिपेयर लागत कैलकुलेटर"
      className="rounded-3xl border border-yellow-400/30 bg-[#0F1F38] p-5 sm:p-6"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-yellow-400 text-slate-950">
            <Calculator className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white sm:text-xl">
              त्वरित वायरिंग व रिपेयर लागत कैलकुलेटर
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              बुकिंग से पहले अपने घर के इलेक्ट्रिकल काम का तुरंत अनुमानित खर्च जानें
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-700 bg-[#091426] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:border-yellow-400/50 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>रीसेट</span>
          </button>
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="min-h-[40px] rounded-xl border border-slate-700 bg-[#091426] px-3.5 py-1.5 text-xs font-semibold text-yellow-400 hover:border-yellow-400/50"
          >
            {expanded ? 'छोटा करें' : 'कैलकुलेटर खोलें'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-5 grid gap-6 lg:grid-cols-12">
          {/* Left Controls */}
          <div className="space-y-4 lg:col-span-7">
            {/* Mode Switch */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#091426] p-1">
              <button
                type="button"
                onClick={() => setMode('wiring')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
                  mode === 'wiring'
                    ? 'bg-yellow-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Zap className="h-4 w-4" />
                <span>वायरिंग व पॉइंट्स</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('repair')}
                className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-bold transition ${
                  mode === 'repair'
                    ? 'bg-yellow-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Wrench className="h-4 w-4" />
                <span>रिपेयर व इंस्टॉलेशन</span>
              </button>
            </div>

            {mode === 'wiring' ? (
              <div className="space-y-3">
                <div>
                  <div className="mb-2 text-xs font-medium text-slate-300">वायरिंग का प्रकार चुनें</div>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(Object.keys(WIRING_RATE_PER_POINT) as WiringType[]).map((wt) => (
                      <button
                        key={wt}
                        type="button"
                        onClick={() => setWiringType(wt)}
                        className={`min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs transition ${
                          wiringType === wt
                            ? 'border-yellow-400 bg-yellow-400/15 text-yellow-300'
                            : 'border-slate-800 bg-[#091426] text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <div className="font-bold">{WIRING_RATE_PER_POINT[wt].label}</div>
                        <div className="font-mono text-[11px] opacity-85">
                          ₹{WIRING_RATE_PER_POINT[wt].rate}/पॉइंट
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <CounterRow
                    label="लाइट / फैन पॉइंट"
                    unitPriceLabel={`₹${WIRING_RATE_PER_POINT[wiringType].rate} प्रति पॉइंट`}
                    value={lightFanPoints}
                    onChange={setLightFanPoints}
                  />
                  <CounterRow
                    label="हैवी पावर पॉइंट (16A AC/गीजर)"
                    unitPriceLabel="₹380 प्रति पॉइंट"
                    value={heavyPoints}
                    onChange={setHeavyPoints}
                  />
                  <CounterRow
                    label="मॉड्यूलर स्विचबोर्ड"
                    unitPriceLabel="₹299 प्रति बोर्ड"
                    value={switchboards}
                    onChange={setSwitchboards}
                  />
                  <CounterRow
                    label="MCB / डिस्ट्रीब्यूशन पैनल"
                    unitPriceLabel="₹499 प्रति पैनल"
                    value={mcbPanels}
                    onChange={setMcbPanels}
                  />
                </div>
              </div>
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                <CounterRow
                  label="शॉर्ट सर्किट / फॉल्ट रिपेयर"
                  unitPriceLabel="₹399 प्रति फॉल्ट"
                  value={faultCount}
                  onChange={setFaultCount}
                />
                <CounterRow
                  label="फैन / झूमर / लाइट फिटिंग"
                  unitPriceLabel="₹349 प्रति यूनिट"
                  value={fanLightCount}
                  onChange={setFanLightCount}
                />
                <CounterRow
                  label="AC पावर पॉइंट / मेटल सॉकेट"
                  unitPriceLabel="₹549 प्रति पॉइंट"
                  value={acSocketCount}
                  onChange={setAcSocketCount}
                />
                <CounterRow
                  label="गीजर / किचन चिमनी पॉइंट"
                  unitPriceLabel="₹449 प्रति यूनिट"
                  value={geyserKitchenCount}
                  onChange={setGeyserKitchenCount}
                />
                <CounterRow
                  label="सबमर्सिबल मोटर / स्टार्टर"
                  unitPriceLabel="₹599 प्रति यूनिट"
                  value={motorPumpCount}
                  onChange={setMotorPumpCount}
                />
                <CounterRow
                  label="इनवर्टर एवं बैटरी सेटअप"
                  unitPriceLabel="₹699 प्रति सेटअप"
                  value={inverterCount}
                  onChange={setInverterCount}
                />
                <CounterRow
                  label="3-फेज चेंजओवर / EV चार्जर"
                  unitPriceLabel="₹899 प्रति यूनिट"
                  value={threePhaseEvCount}
                  onChange={setThreePhaseEvCount}
                />
                <CounterRow
                  label="कॉपर प्लेट अर्थिंग"
                  unitPriceLabel="₹1,899 प्रति पिट"
                  value={earthingCount}
                  onChange={setEarthingCount}
                />
              </div>
            )}

            {/* Add-on Toggles */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setIncludeMaterials((v) => !v)}
                className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3.5 py-2 text-left text-xs transition ${
                  includeMaterials
                    ? 'border-yellow-400 bg-yellow-400/15 text-yellow-200'
                    : 'border-slate-800 bg-[#091426] text-slate-300 hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="font-bold">अनुमानित सामग्री जोड़ें</div>
                  <div className="text-[11px] opacity-80">वायर, स्विच, MCB अनुमान (+60%)</div>
                </div>
                <CheckCircle2
                  className={`h-5 w-5 shrink-0 ${
                    includeMaterials ? 'text-yellow-400' : 'text-slate-600'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => setUrgentVisit((v) => !v)}
                className={`flex min-h-[46px] items-center justify-between rounded-xl border px-3.5 py-2 text-left text-xs transition ${
                  urgentVisit
                    ? 'border-yellow-400 bg-yellow-400/15 text-yellow-200'
                    : 'border-slate-800 bg-[#091426] text-slate-300 hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="font-bold">त्वरित / सेम-डे प्राथमिकता</div>
                  <div className="text-[11px] opacity-80">तेज़ डिस्पैच स्लॉट (+₹150)</div>
                </div>
                <CheckCircle2
                  className={`h-5 w-5 shrink-0 ${
                    urgentVisit ? 'text-yellow-400' : 'text-slate-600'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Right Live Estimate Card */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-[#091426] p-5 lg:col-span-5">
            <div>
              <div className="text-xs font-bold text-yellow-400">
                त्वरित मूल्य अनुमान ({selectedArea.split('(')[0].trim()})
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-mono text-3xl font-extrabold text-white">
                  ₹{estimate.finalPayable}
                </span>
                <span className="text-xs text-slate-400">अनुमानित कुल</span>
              </div>

              <div className="mt-4 space-y-2 border-t border-slate-800 pt-3 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>इलेक्ट्रिशियन श्रम शुल्क</span>
                  <span className="font-mono font-semibold text-white">₹{estimate.laborTotal}</span>
                </div>
                {estimate.materialEstimate > 0 && (
                  <div className="flex justify-between text-slate-300">
                    <span>अनुमानित सामग्री शुल्क</span>
                    <span className="font-mono font-semibold text-white">
                      ₹{estimate.materialEstimate}
                    </span>
                  </div>
                )}
                {estimate.priorityFee > 0 && (
                  <div className="flex justify-between text-slate-300">
                    <span>त्वरित प्राथमिकता स्लॉट</span>
                    <span className="font-mono font-semibold text-white">
                      ₹{estimate.priorityFee}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-300">
                  <span>विजिटिंग व जांच शुल्क</span>
                  <span className="font-mono">+₹{VISITING_CHARGE}</span>
                </div>
                {estimate.hasSelection && (
                  <div className="flex justify-between text-emerald-400">
                    <span>सेवा लेने पर विजिटिंग समायोजन</span>
                    <span className="font-mono font-semibold">-₹{VISITING_CHARGE}</span>
                  </div>
                )}
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                * यह अनुमानित दर है। वास्तविक कार्य लंबाई व पार्ट्स के अनुसार अंतिम बिल साइट जांच
                के बाद तय होता है।
              </p>
            </div>

            <div className="mt-5 space-y-2.5">
              {targetService && (
                <button
                  type="button"
                  onClick={() => onBookWithEstimate(targetService, buildEstimateNote())}
                  className="w-full min-h-[46px] rounded-xl bg-yellow-400 px-4 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-yellow-300"
                >
                  इस अनुमान के साथ बुक करें
                </button>
              )}
              <a
                href={buildWhatsAppShareUrl(buildWhatsappEstimateText(), ownerWhatsappPhone)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full min-h-[44px] items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/30 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-950/50"
              >
                <MessageCircle className="h-4 w-4" />
                <span>अनुमान WhatsApp पर भेजें</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
