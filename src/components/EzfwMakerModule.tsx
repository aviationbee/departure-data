import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toJpeg } from 'html-to-image';
import {
  ArrowLeft,
  Download,
  Edit3,
  FileCode2,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Plus,
  RotateCcw,
  Scale,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { UserInfo } from '../types';

interface Props {
  userInfo: UserInfo;
  onDashboard: () => void;
  onLogout: () => void;
  showToast: (msg: string) => void;
}

interface EzfwRow {
  reg: string;
  regCode: string;
  crewConf: string;
  fltNo: string;
  origin: string;
  dest: string;
  adult: number | string;
  child: number | string;
  infant: number | string;
  totalPax: number | string;
  bag: number | string;
  cgo: number | string;
  uld: number | string;
  pmc: number | string;
  ezfw: string;
  rawEzfw: string;
  status: string;
  isLimitCrossed: boolean;
  mode: string;
}

// --- DATABASE & CONSTANTS ---
const AIRCRAFT_DATABASE: Record<string, Record<string, number>> = {
  ALA: {
    '2/0': 119310, '2/9': 122962, '2/10': 123037, '2/11': 123112,
    '3/0': 119390, '3/9': 123042, '3/10': 123117, '3/11': 123192,
    '4/0': 119470, '4/9': 123122, '4/10': 123197, '4/11': 123272,
  },
  ALB: {
    '2/0': 119858, '2/9': 123510, '2/10': 123585, '2/11': 123660,
    '3/0': 119938, '3/9': 123590, '3/10': 123665, '3/11': 123740,
    '4/0': 120018, '4/9': 123670, '4/10': 123745, '4/11': 123820,
  },
  ALD: {
    '2/0': 118977, '2/9': 122629, '2/10': 122704, '2/11': 122779,
    '3/0': 119057, '3/9': 122709, '3/10': 122784, '3/11': 122859,
    '4/0': 119137, '4/9': 122789, '4/10': 122864, '4/11': 122939,
  },
  AJE: { '2/4': 43140, '2/5': 43215, '2/6': 43290, '3/4': 43220, '3/5': 43295, '3/6': 43370 },
  AJF: { '2/4': 42871, '2/5': 42946, '2/6': 43021, '3/4': 42951, '3/5': 43026, '3/6': 43101 },
  AJG: { '2/4': 42591, '2/5': 42666, '2/6': 42741, '3/4': 42671, '3/5': 42746, '3/6': 42821 },
  AJH: { '2/4': 42574, '2/5': 42649, '2/6': 42724, '3/4': 42654, '3/5': 42729, '3/6': 42804 },
  BBG: { '2/0': 42534, '2/4': 42914, '2/5': 43009, '3/0': 42629, '3/4': 43009, '3/5': 43104 },
  BBH: { '2/0': 42534, '2/4': 42914, '2/5': 43009, '3/0': 42629, '3/4': 43009, '3/5': 43104 },
  SXA: { '2/4': 43557, '2/5': 43632, '2/6': 43707, '3/4': 43642, '3/5': 43717, '3/6': 43792 },
  SPH: {
    '2/4': 41728, '2/5': 41803, '2/6': 41878,
    '3/0': 41513, '3/1': 41588, '3/2': 41663, '3/3': 41738, '3/4': 41813, '3/5': 41888, '3/6': 41963,
  },
  SPR: {
    '2/4': 42277, '2/5': 42352, '2/6': 42427,
    '3/0': 42062, '3/1': 42137, '3/2': 42212, '3/3': 42287, '3/4': 42362, '3/5': 42437, '3/6': 42512,
  },
  ATR_GENERIC: { '2/2': 14015, '3/2': 14095, '2/0': 13865, '3/0': 13945 },
};

const BAGGAGE_OUT: Record<string, number> = {
  DXB: 18, SHJ: 19, AUH: 19, SIN: 18, CAN: 14, DOH: 18, JED: 19,
  BKK: 12, MLE: 13, KUL: 16, RUH: 19, MAA: 12, MCT: 20,
};

const BAGGAGE_IN: Record<string, number> = {
  MAA: 30, MLE: 35, BKK: 30, KUL: 35, SIN: 40, CAN: 40, DXB: 40,
  SHJ: 40, AUH: 40, DOH: 40, JED: 45, RUH: 45, MCT: 38,
};

const STATION_LIST = [
  'DAC', 'CGP', 'CXB', 'CCU', 'DXB', 'AUH', 'SHJ', 'RUH',
  'JED', 'KUL', 'MLE', 'SIN', 'BKK', 'CAN', 'MAA', 'DOH', 'MCT',
];

const ADULT_WEIGHT = 75;
const CHILD_WEIGHT = 35;
const INFANT_WEIGHT = 10;
const ULD_WEIGHT = 68;
const PMC_WEIGHT = 97;

function getAircraftType(input: string): 'AIRBUS' | 'ATR' | 'BOEING' {
  if (!input) return 'BOEING';
  const upper = input.toUpperCase();
  const key = upper.includes('-') ? upper.split('-')[1] : upper;

  if (key.startsWith('AL')) return 'AIRBUS';
  if (key.startsWith('AK')) return 'ATR';
  if (key.startsWith('AJ') || key.startsWith('BB') || key === 'SXA' || key === 'SPH' || key === 'SPR') {
    return 'BOEING';
  }
  return 'BOEING';
}

function getAircraftMaxZFW(regCode: string): number {
  const upper = regCode.toUpperCase();
  const key = upper.includes('-') ? upper.split('-')[1] : upper;

  if (key === 'SXA') return 61000;
  if (key === 'BBG') return 61688;

  const type = getAircraftType(key);
  if (type === 'AIRBUS') return 173000;
  if (type === 'BOEING') return 62731;
  if (type === 'ATR') return 21000;
  return 62731;
}

function getCrewConfOptions(regInput: string): string[] {
  const upper = regInput.toUpperCase();
  const key = upper.includes('-') ? upper.split('-')[1] : upper;

  if (['ALA', 'ALB', 'ALD'].includes(key)) {
    return ['2/0', '2/9', '2/10', '2/11', '3/0', '3/9', '3/10', '3/11', '4/0', '4/9', '4/10', '4/11'];
  }
  if (['AJE', 'AJF', 'AJG', 'AJH', 'BBG', 'BBH', 'SXA'].includes(key)) {
    if (key.startsWith('BB')) return ['2/0', '2/4', '2/5', '3/0', '3/4', '3/5'];
    return ['2/4', '2/5', '2/6', '3/4', '3/5', '3/6'];
  }
  if (['SPH', 'SPR'].includes(key)) {
    return ['2/4', '2/5', '2/6', '3/0', '3/1', '3/2', '3/3', '3/4', '3/5', '3/6'];
  }
  if (key.startsWith('AK')) {
    return ['2/2', '3/2', '2/0', '3/0'];
  }
  return [];
}

function getPerPaxBagWeight(from: string, dest: string): number {
  if (from === 'CAN' && (dest === 'DAC' || dest === 'CGP')) return 31;
  if ((from === 'DAC' && dest === 'CGP') || (from === 'CGP' && dest === 'DAC')) return 15;
  if ((from === 'DAC' && dest === 'CXB') || (from === 'CXB' && dest === 'DAC')) return 10;
  if (from === 'DAC' && dest === 'CCU') return 12;
  if (from === 'CCU' && dest === 'DAC') return 21;
  if (dest === 'DAC' || dest === 'CGP' || dest === 'CXB' || dest === 'CCU') return BAGGAGE_IN[from] || 0;
  return BAGGAGE_OUT[dest] || 0;
}

function computeEzfwValue(params: {
  acReg: string;
  crewConf: string;
  adult: string;
  child: string;
  infant: string;
  bag: string;
  cgo: string;
  uld: string;
  pmc: string;
}): string {
  const inputRaw = params.acReg.toUpperCase();
  const key = inputRaw.includes('-') ? inputRaw.split('-')[1] : inputRaw;
  let dow = 0;

  if (key === 'SXA') dow = AIRCRAFT_DATABASE.SXA[params.crewConf] || 0;
  else if (key.startsWith('AK')) dow = AIRCRAFT_DATABASE.ATR_GENERIC[params.crewConf] || 0;
  else if (AIRCRAFT_DATABASE[key]) dow = AIRCRAFT_DATABASE[key][params.crewConf] || 0;

  const adultNum = parseInt(params.adult, 10) || 0;
  const childNum = parseInt(params.child, 10) || 0;
  const infantNum = parseInt(params.infant, 10) || 0;
  const bagNum = parseFloat(params.bag) || 0;
  const cgoNum = parseFloat(params.cgo) || 0;
  const uldNum = parseFloat(params.uld) || 0;
  const pmcNum = parseFloat(params.pmc) || 0;

  const type = getAircraftType(key);
  const totalPassengerWeight =
    adultNum * ADULT_WEIGHT + childNum * CHILD_WEIGHT + infantNum * INFANT_WEIGHT;
  const extraWeight = type === 'AIRBUS' ? uldNum * ULD_WEIGHT + pmcNum * PMC_WEIGHT : 0;

  const ezfw = totalPassengerWeight + bagNum + cgoNum + extraWeight + dow;
  return ezfw > 0 ? ezfw.toFixed(0) : '';
}

function resolveRouteFromFlightNo(fltStr: string): { org: string; des: string } {
  if (!fltStr) return { org: '', des: '' };
  const fltNum = parseInt(fltStr, 10);
  if (isNaN(fltNum)) return { org: '', des: '' };

  if (fltNum === 341) return { org: 'DAC', des: 'DXB' };
  if (fltNum === 342 || fltNum === 344) return { org: 'DXB', des: 'DAC' };
  if (fltNum >= 141 && fltNum <= 159 && fltNum % 2 !== 0) return { org: 'DAC', des: 'CXB' };
  if (fltNum >= 142 && fltNum <= 160 && fltNum % 2 === 0) return { org: 'CXB', des: 'DAC' };
  if ([201, 203].includes(fltNum)) return { org: 'DAC', des: 'CCU' };
  if ([202, 204].includes(fltNum)) return { org: 'CCU', des: 'DAC' };
  if ([205, 207].includes(fltNum)) return { org: 'DAC', des: 'MAA' };
  if ([206, 208].includes(fltNum)) return { org: 'MAA', des: 'DAC' };
  if ([345, 347].includes(fltNum)) return { org: 'DAC', des: 'SHJ' };
  if ([346, 348].includes(fltNum)) return { org: 'SHJ', des: 'DAC' };
  if (fltNum === 349) return { org: 'DAC', des: 'AUH' };
  if (fltNum === 350) return { org: 'AUH', des: 'DAC' };
  if ([333, 335].includes(fltNum)) return { org: 'DAC', des: 'DOH' };
  if ([334, 336].includes(fltNum)) return { org: 'DOH', des: 'DAC' };
  if ([321, 323].includes(fltNum)) return { org: 'DAC', des: 'MCT' };
  if ([322, 324].includes(fltNum)) return { org: 'MCT', des: 'DAC' };
  if ([315, 317].includes(fltNum)) return { org: 'DAC', des: 'KUL' };
  if ([316, 318].includes(fltNum)) return { org: 'KUL', des: 'DAC' };
  if ([307, 309].includes(fltNum)) return { org: 'DAC', des: 'SIN' };
  if ([308, 310].includes(fltNum)) return { org: 'SIN', des: 'DAC' };
  if ([217, 219].includes(fltNum)) return { org: 'DAC', des: 'BKK' };
  if ([218, 220].includes(fltNum)) return { org: 'BKK', des: 'DAC' };
  if ([325, 327].includes(fltNum)) return { org: 'DAC', des: 'CAN' };
  if ([326, 328].includes(fltNum)) return { org: 'CAN', des: 'DAC' };
  if ([337, 339].includes(fltNum)) return { org: 'DAC', des: 'MLE' };
  if ([338, 340].includes(fltNum)) return { org: 'MLE', des: 'DAC' };
  if ([361, 363].includes(fltNum)) return { org: 'DAC', des: 'JED' };
  if ([362, 364].includes(fltNum)) return { org: 'JED', des: 'DAC' };
  if ([381, 383].includes(fltNum)) return { org: 'DAC', des: 'RUH' };
  if ([382, 384].includes(fltNum)) return { org: 'RUH', des: 'DAC' };

  return { org: '', des: '' };
}

const HeaderTypewriter: React.FC<{ text: string }> = ({ text }) => {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    let idx = 0;
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const startCycle = () => {
      idx = 0;
      setDisplayed('');
      intervalId = setInterval(() => {
        idx += 1;
        setDisplayed(text.slice(0, idx));
        if (idx >= text.length) {
          if (intervalId) clearInterval(intervalId);
          timeoutId = setTimeout(startCycle, 3000);
        }
      }, 120);
    };

    startCycle();

    return () => {
      if (intervalId) clearInterval(intervalId);
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [text]);

  return (
    <span className="inline-block text-cyan-400 font-bold text-xs md:text-sm tracking-[0.15em] border-r-2 border-cyan-400 pr-1 animate-pulse whitespace-nowrap">
      {displayed}
    </span>
  );
};

export const EzfwMakerModule: React.FC<Props> = ({
  userInfo,
  onDashboard,
  onLogout,
  showToast,
}) => {
  const todayIso = new Date().toISOString().split('T')[0];

  const [session, setSession] = useState<string>(() => {
    return localStorage.getItem('ezfw_session') || localStorage.getItem('session') || '';
  });
  const [flightDate, setFlightDate] = useState<string>(() => {
    return localStorage.getItem('ezfw_flightDate') || localStorage.getItem('flightDate') || todayIso;
  });
  const [tableData, setTableData] = useState<EzfwRow[]>(() => {
    try {
      const raw = localStorage.getItem('ezfw_tableData') || localStorage.getItem('tableData');
      if (raw) return JSON.parse(raw);
    } catch (e) {}
    return [];
  });

  const [flstInput, setFlstInput] = useState('');
  const [acReg, setAcReg] = useState('');
  const [crewConf, setCrewConf] = useState('');
  const [fltNo, setFltNo] = useState('');
  const [fromStation, setFromStation] = useState('');
  const [destStation, setDestStation] = useState('');
  const [adult, setAdult] = useState('');
  const [child, setChild] = useState('');
  const [infant, setInfant] = useState('');
  const [totalPax, setTotalPax] = useState('');
  const [bag, setBag] = useState('');
  const [cgo, setCgo] = useState('');
  const [uld, setUld] = useState('');
  const [pmc, setPmc] = useState('');
  const [ezfw, setEzfw] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [showNewReportConfirm, setShowNewReportConfirm] = useState(false);
  const [downloadingJpg, setDownloadingJpg] = useState(false);

  const acRegRef = useRef<HTMLInputElement>(null);
  const exportCardRef = useRef<HTMLDivElement>(null);

  const officerName = (userInfo.userName || 'OFFICER').trim().toUpperCase();
  const rawUsbaId = (userInfo.usbaId || 'N/A').trim().toUpperCase();
  const formattedUsbaId = rawUsbaId.startsWith('USBA-') ? rawUsbaId : `USBA-${rawUsbaId}`;

  const isAirbus = useMemo(() => getAircraftType(acReg) === 'AIRBUS', [acReg]);
  const crewConfOptions = useMemo(() => getCrewConfOptions(acReg), [acReg]);

  const persistData = (nextSession: string, nextDate: string, nextTable: EzfwRow[]) => {
    try {
      localStorage.setItem('ezfw_session', nextSession);
      localStorage.setItem('ezfw_flightDate', nextDate);
      localStorage.setItem('ezfw_tableData', JSON.stringify(nextTable));
    } catch (e) {}
  };

  const handleSessionChange = (val: string) => {
    setSession(val);
    persistData(val, flightDate, tableData);
  };

  const handleDateChange = (val: string) => {
    setFlightDate(val);
    persistData(session, val, tableData);
  };

  const handleRegChange = (rawVal: string) => {
    const upper = rawVal.toUpperCase();
    const airbusNow = getAircraftType(upper) === 'AIRBUS';
    const nextUld = airbusNow ? uld : '';
    const nextPmc = airbusNow ? pmc : '';

    setAcReg(upper);
    if (!airbusNow) {
      setUld('');
      setPmc('');
    }
    setEzfw(
      computeEzfwValue({
        acReg: upper,
        crewConf,
        adult,
        child,
        infant,
        bag,
        cgo,
        uld: nextUld,
        pmc: nextPmc,
      })
    );
  };

  const handleCrewConfChange = (val: string) => {
    setCrewConf(val);
    setEzfw(
      computeEzfwValue({
        acReg,
        crewConf: val,
        adult,
        child,
        infant,
        bag,
        cgo,
        uld,
        pmc,
      })
    );
  };

  const handleFlightNoChange = (val: string) => {
    setFltNo(val);
    const { org, des } = resolveRouteFromFlightNo(val);
    if (org && des) {
      setFromStation(org);
      setDestStation(des);
      const bagPaying = (parseInt(adult, 10) || 0) + (parseInt(child, 10) || 0);
      const nextBag = (bagPaying * getPerPaxBagWeight(org, des)).toFixed(0);
      setBag(nextBag);
      setEzfw(
        computeEzfwValue({
          acReg,
          crewConf,
          adult,
          child,
          infant,
          bag: nextBag,
          cgo,
          uld,
          pmc,
        })
      );
    }
  };

  const handleRouteChange = (nextFrom: string, nextDest: string) => {
    setFromStation(nextFrom);
    setDestStation(nextDest);
    const bagPaying = (parseInt(adult, 10) || 0) + (parseInt(child, 10) || 0);
    const nextBag = (bagPaying * getPerPaxBagWeight(nextFrom, nextDest)).toFixed(0);
    setBag(nextBag);
    setEzfw(
      computeEzfwValue({
        acReg,
        crewConf,
        adult,
        child,
        infant,
        bag: nextBag,
        cgo,
        uld,
        pmc,
      })
    );
  };

  const handlePaxChange = (field: 'adult' | 'child' | 'infant', val: string) => {
    const nextAdult = field === 'adult' ? val : adult;
    const nextChild = field === 'child' ? val : child;
    const nextInfant = field === 'infant' ? val : infant;

    if (field === 'adult') setAdult(val);
    if (field === 'child') setChild(val);
    if (field === 'infant') setInfant(val);

    const aNum = parseInt(nextAdult, 10) || 0;
    const cNum = parseInt(nextChild, 10) || 0;
    const iNum = parseInt(nextInfant, 10) || 0;
    setTotalPax(String(aNum + cNum + iNum));

    const bagPaying = aNum + cNum;
    const nextBag = (bagPaying * getPerPaxBagWeight(fromStation, destStation)).toFixed(0);
    setBag(nextBag);

    setEzfw(
      computeEzfwValue({
        acReg,
        crewConf,
        adult: nextAdult,
        child: nextChild,
        infant: nextInfant,
        bag: nextBag,
        cgo,
        uld,
        pmc,
      })
    );
  };

  const handleLoadInputChange = (field: 'bag' | 'cgo' | 'uld' | 'pmc', val: string) => {
    const nextBag = field === 'bag' ? val : bag;
    const nextCgo = field === 'cgo' ? val : cgo;
    const nextUld = field === 'uld' ? val : uld;
    const nextPmc = field === 'pmc' ? val : pmc;

    if (field === 'bag') setBag(val);
    if (field === 'cgo') setCgo(val);
    if (field === 'uld') setUld(val);
    if (field === 'pmc') setPmc(val);

    setEzfw(
      computeEzfwValue({
        acReg,
        crewConf,
        adult,
        child,
        infant,
        bag: nextBag,
        cgo: nextCgo,
        uld: nextUld,
        pmc: nextPmc,
      })
    );
  };

  const clearInputs = () => {
    setFltNo('');
    setAdult('');
    setChild('');
    setInfant('');
    setTotalPax('');
    setBag('');
    setCgo('');
    setUld('');
    setPmc('');
    setEzfw('');
    setFromStation('');
    setDestStation('');
    setEditingIndex(null);
  };

  // --- FLST AUTO GENERATOR ---
  const generateFromFLST = () => {
    const text = flstInput.trim();
    if (!text || !session || !flightDate) {
      showToast('PLEASE FILL FLST, SESSION, AND DATE.');
      return;
    }

    const lines = text.split('\n');
    interface ParsedFlt {
      fltNo: number;
      origin: string;
      dest: string;
      timeMins: number;
      reg: string;
      pax: number;
    }
    const parsedFlights: Record<number, ParsedFlt> = {};
    const intlStations = [
      'CCU', 'SIN', 'MLE', 'BKK', 'MCT', 'CAN', 'MAA',
      'DOH', 'DXB', 'AUH', 'SHJ', 'RUH', 'JED', 'KUL',
    ];

    lines.forEach((line) => {
      if (line.trim() === '') return;
      const parts = line.trim().split(/\s+/);
      if (parts.length < 5) return;

      const bsIndex = parts.indexOf('BS');
      if (bsIndex === -1) return;

      const fltNum = parseInt(parts[bsIndex + 1], 10);
      if (isNaN(fltNum)) return;

      const origin = parts[bsIndex + 2];
      const dest = parts[bsIndex + 3];

      if (!intlStations.includes(origin) && !intlStations.includes(dest)) {
        return;
      }

      let timeStr = '';
      let isPM = false;
      for (let i = 0; i < parts.length; i++) {
        if (/\d{2}:\d{2}/.test(parts[i])) {
          timeStr = parts[i];
          if (parts[i + 1] === 'PM') isPM = true;
          if (parts[i + 1] === 'AM') isPM = false;
          break;
        }
      }

      let timeMins = 0;
      if (timeStr) {
        const [hhRaw, mmRaw] = timeStr.split(':').map(Number);
        let hh = hhRaw;
        if (isPM && hh < 12) hh += 12;
        if (!isPM && hh === 12) hh = 0;
        timeMins = hh * 60 + mmRaw;
      }

      let reg = '';
      for (let i = 0; i < parts.length; i++) {
        if (
          parts[i].startsWith('S2-') ||
          parts[i].startsWith('PK-') ||
          parts[i].startsWith('HS-') ||
          parts[i].startsWith('TC-') ||
          parts[i] === 'SXA' ||
          parts[i] === 'SPH' ||
          parts[i] === 'SPR'
        ) {
          reg = parts[i];
          break;
        }
      }

      let pax = 0;
      for (let i = parts.length - 1; i >= 0; i--) {
        if (!isNaN(Number(parts[i])) && parts[i].length <= 3) {
          pax = parseInt(parts[i], 10);
          break;
        }
      }

      parsedFlights[fltNum] = { fltNo: fltNum, origin, dest, timeMins, reg, pax };
    });

    const flightsToAdd: ParsedFlt[] = [];
    let startMins = 0;
    let endMins = 0;
    if (session === 'MORNING') {
      startMins = 360;
      endMins = 840;
    } else if (session === 'EVENING') {
      startMins = 845;
      endMins = 1435;
    }

    Object.values(parsedFlights).forEach((flt) => {
      if (flt.fltNo % 2 !== 0) {
        if (flt.timeMins >= startMins && flt.timeMins <= endMins) {
          flightsToAdd.push(flt);
          const arrivalFlt = parsedFlights[flt.fltNo + 1];
          if (arrivalFlt) flightsToAdd.push(arrivalFlt);
        }
      }
    });

    const newRows: EzfwRow[] = flightsToAdd.map((flt) => {
      let key = flt.reg;
      if (key && key.includes('-')) key = key.split('-')[1];

      const type = getAircraftType(key || '');

      let defaultCrewConf = '';
      if (key) {
        if (type === 'AIRBUS') defaultCrewConf = '2/10';
        else if (type === 'BOEING') defaultCrewConf = '2/5';
        else if (type === 'ATR') defaultCrewConf = '2/2';
      }

      let dow = 0;
      if (key) {
        if (key === 'SXA') dow = AIRCRAFT_DATABASE.SXA[defaultCrewConf] || 0;
        else if (key.startsWith('AK')) dow = AIRCRAFT_DATABASE.ATR_GENERIC[defaultCrewConf] || 0;
        else if (AIRCRAFT_DATABASE[key]) dow = AIRCRAFT_DATABASE[key][defaultCrewConf] || 0;
      }

      let finalPax = flt.pax;
      if (type === 'ATR' && finalPax > 72) finalPax = 72;
      else if (type === 'BOEING' && finalPax > 189) finalPax = 189;
      else if (type === 'AIRBUS' && finalPax > 436) finalPax = 436;

      const perPaxBagWeight = getPerPaxBagWeight(flt.origin, flt.dest);
      const bagWeight = finalPax * perPaxBagWeight;
      const paxWeight = finalPax * 75;
      const computedEzfw = dow + paxWeight + bagWeight;

      const maxZfw = getAircraftMaxZFW(flt.reg || type);
      const isLimitCrossed = computedEzfw > maxZfw;
      const statusText = isLimitCrossed ? 'LIMIT CROSSED' : 'WITHIN LIMIT';
      const finalEZFWValue = isLimitCrossed ? maxZfw : computedEzfw;

      let displayReg = flt.reg || type;
      if (key === 'SXA') displayReg = 'HS-SXA';
      else if (key === 'SPH') displayReg = 'TC-SPH';
      else if (key === 'SPR') displayReg = 'TC-SPR';

      return {
        reg: displayReg,
        regCode: key || type,
        crewConf: defaultCrewConf,
        fltNo: `BS-${flt.fltNo}`,
        origin: flt.origin,
        dest: flt.dest,
        adult: finalPax,
        child: 0,
        infant: 0,
        totalPax: finalPax,
        bag: bagWeight,
        cgo: 0,
        uld: '-',
        pmc: '-',
        ezfw: finalEZFWValue.toFixed(0),
        rawEzfw: computedEzfw.toFixed(0),
        status: statusText,
        isLimitCrossed,
        mode: 'ACTUAL',
      };
    });

    const combined = [...tableData, ...newRows].sort((a, b) => {
      const fltA = parseInt(a.fltNo.replace(/\D/g, ''), 10) || 0;
      const fltB = parseInt(b.fltNo.replace(/\D/g, ''), 10) || 0;
      return fltA - fltB;
    });

    setTableData(combined);
    persistData(session, flightDate, combined);
    setFlstInput('');
    showToast(`FLIGHTS GENERATED SUCCESSFULLY! (${newRows.length})`);
  };

  const addRow = () => {
    if (!acReg || !fltNo) {
      showToast('PLEASE FILL AIRCRAFT AND FLIGHT NUMBER');
      return;
    }

    const currentEZFW = parseFloat(ezfw) || 0;
    const maxZfw = getAircraftMaxZFW(acReg);
    let statusText = 'WITHIN LIMIT';
    let isLimitCrossed = false;
    let displayEZFW = currentEZFW;

    if (currentEZFW > maxZfw) {
      isLimitCrossed = true;
      statusText = 'LIMIT CROSSED';
      displayEZFW = maxZfw;
    }

    let displayReg = acReg;
    const key = acReg.includes('-') ? acReg.split('-')[1] : acReg;

    if (['BBG', 'BBH'].includes(key)) displayReg = `PK-${key}`;
    else if (key === 'SXA') displayReg = 'HS-SXA';
    else if (['SPH', 'SPR'].includes(key)) displayReg = `TC-${key}`;
    else if (key.length === 3) displayReg = `S2-${key}`;

    const rowObject: EzfwRow = {
      reg: displayReg,
      regCode: acReg,
      crewConf,
      fltNo: `BS-${fltNo}`,
      origin: fromStation || '',
      dest: destStation || '',
      adult: adult || 0,
      child: child || 0,
      infant: infant || 0,
      bag: bag || 0,
      cgo: cgo || 0,
      uld: uld || '-',
      pmc: pmc || '-',
      ezfw: displayEZFW.toFixed(0),
      rawEzfw: currentEZFW.toFixed(0),
      status: statusText,
      isLimitCrossed,
      mode: 'ACTUAL',
      totalPax,
    };

    const nextTable = [...tableData];
    if (editingIndex !== null && editingIndex >= 0 && editingIndex < nextTable.length) {
      nextTable[editingIndex] = rowObject;
    } else {
      nextTable.push(rowObject);
    }

    nextTable.sort((a, b) => {
      const fltA = parseInt(a.fltNo.replace(/\D/g, ''), 10) || 0;
      const fltB = parseInt(b.fltNo.replace(/\D/g, ''), 10) || 0;
      return fltA - fltB;
    });

    setTableData(nextTable);
    persistData(session, flightDate, nextTable);
    clearInputs();
    acRegRef.current?.focus();
    showToast(editingIndex !== null ? 'FLIGHT ROW UPDATED!' : 'FLIGHT ADDED TO EZFW TABLE!');
  };

  const editRow = (index: number) => {
    const data = tableData[index];
    if (!data) return;
    setEditingIndex(index);
    setAcReg(data.regCode);
    setCrewConf(data.crewConf);
    setFltNo(data.fltNo.replace(/^BS-/, ''));
    setFromStation(data.origin);
    setDestStation(data.dest);
    setAdult(String(data.adult));
    setChild(String(data.child));
    setInfant(String(data.infant));

    const tot =
      (parseInt(String(data.adult), 10) || 0) +
      (parseInt(String(data.child), 10) || 0) +
      (parseInt(String(data.infant), 10) || 0);
    setTotalPax(String(tot));

    setUld(data.uld === '-' ? '' : String(data.uld));
    setPmc(data.pmc === '-' ? '' : String(data.pmc));
    setBag(String(data.bag));
    setCgo(String(data.cgo));
    setEzfw(data.rawEzfw || data.ezfw);
  };

  const deleteRow = (index: number) => {
    const nextTable = tableData.filter((_, i) => i !== index);
    setTableData(nextTable);
    persistData(session, flightDate, nextTable);
    if (editingIndex !== null) clearInputs();
  };

  const handlePreviousRow = () => {
    if (tableData.length > 0) {
      const nextTable = tableData.slice(0, -1);
      setTableData(nextTable);
      persistData(session, flightDate, nextTable);
      showToast('LAST ROW REMOVED');
    }
  };

  const confirmNewReport = () => {
    setTableData([]);
    persistData(session, flightDate, []);
    setAcReg('');
    setCrewConf('');
    clearInputs();
    setShowNewReportConfirm(false);
    showToast('NEW EZFW REPORT READY');
  };

  // --- EXPORT HTML REPORT (DOWNLOAD PDF / HTML) ---
  const getReportHeaderHTML = () => {
    const sess = session || 'SESSION';
    const dVal = flightDate || 'DATE';
    return `
    <div class="report-header" style="text-align:center; margin-bottom: 30px; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; color: #0b2265; position: relative; padding-bottom: 15px; border-bottom: 3px double #0b2265;">
        <div style="display: inline-block; vertical-align: middle; margin-right: 15px;">
            <span style="font-size: 38px; font-weight: 900; letter-spacing: 2px; color: #0b2265; text-transform: uppercase;">US-BANGLA AIRLINES</span>
        </div>
        <div style="font-size: 14px; color: #e11a22; font-weight: bold; letter-spacing: 4px; margin-top: 5px; text-transform: uppercase;">LOAD CONTROL DEPARTMENT</div>
        <h2 style="margin: 15px 0 5px 0; font-size: 20px; font-weight: 700; color: #333; text-transform: uppercase; background: #f4f6f9; display: inline-block; padding: 6px 20px; border-radius: 20px; border: 1px solid #ddd;">
            EZFW REPORT FOR ${sess}
        </h2>
        <div style="margin-top: 8px; font-size: 15px; color: #555; font-weight: 600;">DATE: <span style="color: #0b2265;">${dVal}</span></div>
    </div>`;
  };

  const getReportFooterHTML = () => {
    return `
    <div style="display: flex; justify-content: space-between; align-items: stretch; margin-top: 40px; width: 100%; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;">
        <div style="background: #fff5f5; color: #c53030; padding: 20px; border-left: 5px solid #e11a22; font-weight: bold; font-size: 13px; max-width: 55%; border-radius: 4px; box-shadow: 0 1px 3px rgba(0,0,0,0.05); display: flex; align-items: center;">
            <div>
                <span style="font-size: 14px; text-transform: uppercase; color: #e11a22; display: block; margin-bottom: 5px;">⚠️ Verification Alert</span>
                NOTE: PLEASE CROSS-CHECK WITH THE DUTY LOAD CONTROLLER FOR THE ACTUAL ZERO FUEL WEIGHT (ZFW) BEFORE DEPARTURE.
            </div>
        </div>
        <div style="background: linear-gradient(135deg, #0b2265 0%, #1a365d 100%); color: white; padding: 20px; border-radius: 6px; text-align: center; min-width: 260px; box-shadow: 0 4px 10px rgba(11,34,101,0.15);">
            <p style="margin: 0; font-size: 10px; font-weight: 700; letter-spacing: 2px; color: #9bb1ff; text-transform: uppercase;">REPORT PREPARED BY</p>
            <h3 style="margin: 8px 0 4px 0; font-size: 18px; font-weight: 800; text-transform: uppercase; letter-spacing: 1px; color: #fff;">${officerName}</h3>
            <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; color: #fbbf24; letter-spacing: 1px; text-transform: uppercase;">ID: ${formattedUsbaId}</p>
            <div style="display: inline-block; height: 1px; width: 40px; background: #e11a22; margin-bottom: 8px;"></div>
            <p style="margin: 0; font-size: 11px; font-weight: 600; color: #cbd5e1; text-transform: uppercase; letter-spacing: 1px;">LOAD CONTROL OFFICER</p>
        </div>
    </div>`;
  };

  const getReportTableHTML = () => {
    const headerCells = ['REG', 'FLT NO', 'ORG', 'DES', 'ADT', 'CHD', 'INF', 'BAG', 'CGO', 'ULD', 'PMC', 'EZFW', 'STATUS']
      .map(
        (h) =>
          `<th style="border: 1px solid #0b2265; padding: 12px 10px; text-align: center; font-size: 14px; font-weight: 700; background-color: #0b2265; color: #ffffff; text-transform: uppercase; letter-spacing: 0.5px;">${h}</th>`
      )
      .join('');

    const bodyRows = tableData
      .map((row) => {
        const fltNum = parseInt(row.fltNo.replace(/\D/g, ''), 10);
        const rowBg = !isNaN(fltNum) && fltNum % 2 === 0 ? '#bae6fd' : '#ffffff';
        const statusHtml = row.isLimitCrossed
          ? '<span style="background-color: #fee2e2; color: #ef4444; padding: 6px 12px; border-radius: 12px; font-weight: bold; font-size: 13px;">LIMIT CROSSED</span>'
          : '<span style="background-color: #dcfce7; color: #22c55e; padding: 6px 12px; border-radius: 12px; font-weight: bold; font-size: 13px;">WITHIN LIMIT</span>';

        const tdStyle = 'border: 1px solid #e2e8f0; padding: 12px 10px; text-align: center; font-size: 14px; font-weight: bold;';
        return `<tr style="background-color: ${rowBg};">
          <td style="${tdStyle}">${row.reg}</td>
          <td style="${tdStyle}">${row.fltNo}</td>
          <td style="${tdStyle}">${row.origin}</td>
          <td style="${tdStyle}">${row.dest}</td>
          <td style="${tdStyle}">${row.adult}</td>
          <td style="${tdStyle}">${row.child}</td>
          <td style="${tdStyle}">${row.infant}</td>
          <td style="${tdStyle}">${row.bag}</td>
          <td style="${tdStyle}">${row.cgo}</td>
          <td style="${tdStyle}">${row.uld}</td>
          <td style="${tdStyle}">${row.pmc}</td>
          <td style="${tdStyle} color: ${row.isLimitCrossed ? '#ef4444' : '#1e293b'};">${row.ezfw}</td>
          <td style="${tdStyle}">${statusHtml}</td>
        </tr>`;
      })
      .join('');

    return `<table style="width: 100%; border-collapse: collapse; color: #1e293b; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05);">
      <thead><tr>${headerCells}</tr></thead>
      <tbody>${bodyRows}</tbody>
    </table>`;
  };

  const downloadTable = () => {
    const header = getReportHeaderHTML();
    const footer = getReportFooterHTML();
    const table = getReportTableHTML();
    const blob = new Blob(
      [
        `<html><head><title>EZFW REPORT</title><style>body { font-family: 'Helvetica Neue', Arial, sans-serif; padding: 40px; background-color: #fff; text-transform: uppercase; }</style></head><body>${header}${table}${footer}</body></html>`,
      ],
      { type: 'text/html' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `EZFW_REPORT_${flightDate}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`REPORT DOWNLOADED: EZFW_REPORT_${flightDate}.html`);
  };

  const downloadJPG = async () => {
    if (!exportCardRef.current) return;
    try {
      setDownloadingJpg(true);
      const dataUrl = await toJpeg(exportCardRef.current, {
        quality: 0.98,
        pixelRatio: 2,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      link.download = `EZFW_REPORT_${flightDate}.jpg`;
      link.href = dataUrl;
      link.click();
      showToast(`JPG DOWNLOADED: EZFW_REPORT_${flightDate}.jpg`);
    } catch (err) {
      console.error('EZFW JPG export error:', err);
      showToast('COULD NOT GENERATE JPG. PLEASE TRY AGAIN.');
    } finally {
      setDownloadingJpg(false);
    }
  };

  const inputClass =
    'w-full h-[45px] px-3 rounded-lg bg-white text-slate-900 font-bold text-sm uppercase focus:outline-none focus:bg-[#ffe6e6] focus:border-2 focus:border-[#ff5252] transition-all placeholder:text-slate-400 font-sans';

  return (
    <div className="flex-1 p-3 md:p-6 min-h-screen flex flex-col items-center uppercase">
      <div className="max-w-7xl w-full bg-slate-900/85 backdrop-blur-xl border border-slate-700/60 shadow-2xl rounded-2xl p-4 md:p-6 text-white">
        {/* APP HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 mb-5 border-b border-slate-700/60">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-teal-600 flex items-center justify-center shadow-lg">
              <Scale className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm md:text-base font-black text-white tracking-wider">
                  EZFW MAKER
                </span>
                <span className="text-[11px] font-mono font-bold text-amber-300">
                  OFFICER: {officerName} ({formattedUsbaId})
                </span>
                <span className="text-[10px] font-mono text-slate-400">[ACTUAL MODE]</span>
              </div>
              <div className="mt-0.5">
                <HeaderTypewriter text="INVENTED BY RADOAN RASEL" />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onDashboard}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 cursor-pointer transition-all shadow"
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>DASHBOARD</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs tracking-wider uppercase flex items-center gap-1.5 cursor-pointer transition-all shadow"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>LOG OUT</span>
            </button>
          </div>
        </div>

        {/* FLST INPUT BOX */}
        <div className="mb-4">
          <textarea
            rows={3}
            value={flstInput}
            onChange={(e) => setFlstInput(e.target.value)}
            placeholder="PASTE FLST DATA HERE..."
            className="w-full p-3 rounded-lg bg-white text-slate-900 font-mono text-sm uppercase resize-y focus:outline-none focus:bg-[#ffe6e6] focus:border-2 focus:border-[#ff5252] transition-all placeholder:text-slate-400"
          />
        </div>

        {/* TOP GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8 gap-3 mb-4 items-center">
          <select
            value={session}
            onChange={(e) => handleSessionChange(e.target.value)}
            className={`${inputClass} cursor-pointer ${session ? 'text-slate-900' : 'text-slate-500'}`}
          >
            <option value="" disabled>
              SESSION
            </option>
            <option value="MORNING">MORNING</option>
            <option value="EVENING">EVENING</option>
          </select>

          <input
            type="date"
            value={flightDate}
            onChange={(e) => handleDateChange(e.target.value)}
            className={inputClass}
          />

          <button
            type="button"
            onClick={generateFromFLST}
            className="h-[45px] px-4 rounded-lg bg-[#4CAF50] hover:bg-[#43a047] text-white font-black text-sm tracking-wider uppercase flex items-center justify-center gap-1.5 cursor-pointer transition-all shadow"
          >
            <Sparkles className="w-4 h-4" />
            <span>GENERATE</span>
          </button>

          {/* A/C REG */}
          <div>
            <input
              ref={acRegRef}
              list="ezfwAcRegList"
              type="text"
              value={acReg}
              onChange={(e) => handleRegChange(e.target.value)}
              placeholder="A/C REG (e.g. HS-SXA)"
              className={inputClass}
            />
            <datalist id="ezfwAcRegList">
              <option value="S2-ALA" />
              <option value="S2-ALB" />
              <option value="S2-ALD" />
              <option value="S2-AJE" />
              <option value="S2-AJF" />
              <option value="S2-AJG" />
              <option value="S2-AJH" />
              <option value="PK-BBG" />
              <option value="PK-BBH" />
              <option value="HS-SXA" />
              <option value="TC-SPH" />
              <option value="TC-SPR" />
              <option value="S2-AKA" />
              <option value="S2-AKB" />
              <option value="S2-AKC" />
              <option value="S2-AKD" />
              <option value="S2-AKE" />
            </datalist>
          </div>

          {/* CREW CONF */}
          <div>
            <input
              list="ezfwCrewConfList"
              type="text"
              value={crewConf}
              onChange={(e) => handleCrewConfChange(e.target.value)}
              placeholder="CREW CONF"
              className={inputClass}
            />
            <datalist id="ezfwCrewConfList">
              {crewConfOptions.map((opt) => (
                <option key={opt} value={opt} />
              ))}
            </datalist>
          </div>

          {/* FLIGHT NO */}
          <div className="flex items-center bg-white rounded-lg px-3 h-[45px] border border-transparent focus-within:bg-[#ffe6e6] focus-within:border-2 focus-within:border-[#ff5252]">
            <span className="text-slate-900 font-black mr-1.5 text-sm">BS-</span>
            <input
              type="text"
              inputMode="numeric"
              value={fltNo}
              onChange={(e) => handleFlightNoChange(e.target.value)}
              placeholder="FLIGHT NO"
              className="w-full h-full bg-transparent text-slate-900 font-bold text-sm uppercase focus:outline-none placeholder:text-slate-400"
            />
          </div>

          {/* FROM */}
          <select
            value={fromStation}
            onChange={(e) => handleRouteChange(e.target.value, destStation)}
            className={`${inputClass} cursor-pointer ${fromStation ? 'text-slate-900' : 'text-slate-500'}`}
          >
            <option value="" disabled>
              FROM
            </option>
            {STATION_LIST.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          {/* DESTINATION */}
          <select
            value={destStation}
            onChange={(e) => handleRouteChange(fromStation, e.target.value)}
            className={`${inputClass} cursor-pointer ${destStation ? 'text-slate-900' : 'text-slate-500'}`}
          >
            <option value="" disabled>
              DESTINATION
            </option>
            {STATION_LIST.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        {/* MID GRID */}
        <div
          className={`grid grid-cols-2 sm:grid-cols-3 ${
            isAirbus ? 'lg:grid-cols-8' : 'lg:grid-cols-6'
          } gap-3 mb-4`}
        >
          <div className="flex flex-col">
            <label className="text-[11px] font-bold text-slate-200 mb-1 tracking-wider">ADULT</label>
            <input
              type="number"
              placeholder="0"
              value={adult}
              onChange={(e) => handlePaxChange('adult', e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col">
            <label className="text-[11px] font-bold text-slate-200 mb-1 tracking-wider">CHILD</label>
            <input
              type="number"
              placeholder="0"
              value={child}
              onChange={(e) => handlePaxChange('child', e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col">
            <label className="text-[11px] font-bold text-slate-200 mb-1 tracking-wider">INFANT</label>
            <input
              type="number"
              placeholder="0"
              value={infant}
              onChange={(e) => handlePaxChange('infant', e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col">
            <label className="text-[11px] font-bold text-slate-200 mb-1 tracking-wider">TOTAL PAX</label>
            <input
              type="number"
              readOnly
              value={totalPax}
              className="w-full h-[45px] px-3 rounded-lg bg-slate-200 text-slate-900 font-black text-sm uppercase cursor-not-allowed"
            />
          </div>

          <div className="flex flex-col">
            <label className="text-[11px] font-bold text-slate-200 mb-1 tracking-wider">TOTAL BAG</label>
            <input
              type="number"
              value={bag}
              onChange={(e) => handleLoadInputChange('bag', e.target.value)}
              className={inputClass}
            />
          </div>

          <div className="flex flex-col">
            <label className="text-[11px] font-bold text-slate-200 mb-1 tracking-wider">CARGO</label>
            <input
              type="number"
              value={cgo}
              onChange={(e) => handleLoadInputChange('cgo', e.target.value)}
              className={inputClass}
            />
          </div>

          {isAirbus && (
            <>
              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-cyan-300 mb-1 tracking-wider">ULD (x68)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={uld}
                  onChange={(e) => handleLoadInputChange('uld', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div className="flex flex-col">
                <label className="text-[11px] font-bold text-cyan-300 mb-1 tracking-wider">PMC (x97)</label>
                <input
                  type="number"
                  placeholder="0"
                  value={pmc}
                  onChange={(e) => handleLoadInputChange('pmc', e.target.value)}
                  className={inputClass}
                />
              </div>
            </>
          )}
        </div>

        {/* BOTTOM GRID: EZFW (AUTO) + ADD */}
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end mb-5">
          <div className="flex flex-col">
            <label className="text-[11px] font-bold text-cyan-300 mb-1 tracking-wider">
              EZFW (AUTO)
            </label>
            <input
              type="text"
              readOnly
              value={ezfw}
              placeholder="AUTO CALCULATED EZFW"
              className="w-full h-[45px] px-3 rounded-lg bg-slate-100 text-slate-900 font-black text-base uppercase cursor-not-allowed font-mono tabular-nums"
            />
          </div>

          <button
            type="button"
            onClick={addRow}
            className="h-[45px] px-8 rounded-lg bg-[#00bcd4] hover:bg-[#0288a7] text-white font-black text-sm tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer transition-all shadow-lg"
          >
            <Plus className="w-4 h-4" />
            <span>{editingIndex !== null ? 'UPDATE' : 'ADD'}</span>
          </button>
        </div>

        {/* ACTIONS BAR */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          <button
            type="button"
            onClick={handlePreviousRow}
            className="py-3 px-4 rounded-lg bg-[#00bcd4] hover:bg-[#0288a7] text-white font-black text-xs md:text-sm tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer transition-all shadow"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>PREVIOUS</span>
          </button>

          <button
            type="button"
            onClick={downloadTable}
            className="py-3 px-4 rounded-lg bg-[#00bcd4] hover:bg-[#0288a7] text-white font-black text-xs md:text-sm tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer transition-all shadow"
          >
            <FileCode2 className="w-4 h-4" />
            <span>DOWNLOAD PDF</span>
          </button>

          <button
            type="button"
            onClick={downloadJPG}
            disabled={downloadingJpg}
            className="py-3 px-4 rounded-lg bg-[#00bcd4] hover:bg-[#0288a7] text-white font-black text-xs md:text-sm tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer transition-all shadow disabled:opacity-60"
          >
            <ImageIcon className="w-4 h-4" />
            <span>{downloadingJpg ? 'GENERATING JPG...' : 'DOWNLOAD JPG'}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowNewReportConfirm(true)}
            className="py-3 px-4 rounded-lg bg-[#f44336] hover:bg-[#d32f2f] text-white font-black text-xs md:text-sm tracking-wider uppercase flex items-center justify-center gap-2 cursor-pointer transition-all shadow"
          >
            <RotateCcw className="w-4 h-4" />
            <span>NEW REPORT</span>
          </button>
        </div>

        {/* RESULT TABLE */}
        <div className="w-full overflow-x-auto rounded-lg border border-white/20 shadow-inner">
          <table className="w-full border-collapse min-w-[900px] font-sans tabular-nums text-sm">
            <thead>
              <tr className="bg-[#00bcd4] text-white font-bold">
                <th className="border border-white/25 px-2 py-2.5 text-center">EDIT</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">REG</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">FLT NO</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">ORG</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">DES</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">ADT</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">CHD</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">INF</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">BAG</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">CGO</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">ULD</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">PMC</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">EZFW</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">STATUS</th>
                <th className="border border-white/25 px-2 py-2.5 text-center">ACTION</th>
              </tr>
            </thead>
            <tbody className="bg-white/5">
              {tableData.length === 0 ? (
                <tr>
                  <td colSpan={15} className="p-8 text-center text-slate-300 font-bold">
                    NO FLIGHTS ADDED YET. ENTER FLIGHT DETAILS OR PASTE FLST ABOVE TO GENERATE.
                  </td>
                </tr>
              ) : (
                tableData.map((row, idx) => (
                  <tr key={`${row.fltNo}-${idx}`} className="hover:bg-white/10 transition-colors">
                    <td className="border border-white/20 px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => editRow(idx)}
                        className="px-2.5 py-1 rounded bg-[#FF9800] hover:bg-[#F57C00] text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>EDIT</span>
                      </button>
                    </td>
                    <td className="border border-white/20 px-2 py-2 text-center font-bold">{row.reg}</td>
                    <td className="border border-white/20 px-2 py-2 text-center font-bold text-cyan-300">
                      {row.fltNo}
                    </td>
                    <td className="border border-white/20 px-2 py-2 text-center">{row.origin}</td>
                    <td className="border border-white/20 px-2 py-2 text-center">{row.dest}</td>
                    <td className="border border-white/20 px-2 py-2 text-center">{row.adult}</td>
                    <td className="border border-white/20 px-2 py-2 text-center">{row.child}</td>
                    <td className="border border-white/20 px-2 py-2 text-center">{row.infant}</td>
                    <td className="border border-white/20 px-2 py-2 text-center">{row.bag}</td>
                    <td className="border border-white/20 px-2 py-2 text-center">{row.cgo}</td>
                    <td className="border border-white/20 px-2 py-2 text-center">{row.uld}</td>
                    <td className="border border-white/20 px-2 py-2 text-center">{row.pmc}</td>
                    <td
                      className={`border border-white/20 px-2 py-2 text-center font-black ${
                        row.isLimitCrossed ? 'text-[#f44336]' : 'text-white'
                      }`}
                    >
                      {row.ezfw}
                    </td>
                    <td
                      className={`border border-white/20 px-2 py-2 text-center font-black ${
                        row.isLimitCrossed ? 'text-[#f44336]' : 'text-[#4CAF50]'
                      }`}
                    >
                      {row.status}
                    </td>
                    <td className="border border-white/20 px-2 py-2 text-center">
                      <button
                        type="button"
                        onClick={() => deleteRow(idx)}
                        className="px-2.5 py-1 rounded bg-[#f44336] hover:bg-[#d32f2f] text-white font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>DELETE</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW REPORT CONFIRMATION MODAL */}
      {showNewReportConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="bg-slate-900 border-2 border-rose-500 rounded-2xl max-w-md w-full p-6 text-center shadow-2xl uppercase">
            <h3 className="text-lg font-black text-rose-400 tracking-wider mb-2">
              CONFIRM NEW REPORT
            </h3>
            <p className="text-sm font-bold text-slate-200 mb-6">
              START NEW REPORT? CURRENT TABLE DATA WILL BE CLEARED.
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={confirmNewReport}
                className="flex-1 py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-black text-xs tracking-wider cursor-pointer"
              >
                YES, CLEAR DATA
              </button>
              <button
                type="button"
                onClick={() => setShowNewReportConfirm(false)}
                className="flex-1 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 font-black text-xs tracking-wider cursor-pointer"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OFFSCREEN WHITE-CARD RENDERER FOR CLEAN JPG EXPORT */}
      <div
        aria-hidden="true"
        className="fixed -left-[99999px] top-0 pointer-events-none"
      >
        <div
          ref={exportCardRef}
          style={{
            width: '1050px',
            padding: '45px',
            backgroundColor: '#ffffff',
            fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
            textTransform: 'uppercase',
            color: '#1e293b',
          }}
        >
          {/* Header */}
          <div
            style={{
              textAlign: 'center',
              marginBottom: '30px',
              color: '#0b2265',
              paddingBottom: '15px',
              borderBottom: '3px double #0b2265',
            }}
          >
            <div>
              <span
                style={{
                  fontSize: '38px',
                  fontWeight: 900,
                  letterSpacing: '2px',
                  color: '#0b2265',
                }}
              >
                US-BANGLA AIRLINES
              </span>
            </div>
            <div
              style={{
                fontSize: '14px',
                color: '#e11a22',
                fontWeight: 'bold',
                letterSpacing: '4px',
                marginTop: '5px',
              }}
            >
              LOAD CONTROL DEPARTMENT
            </div>
            <h2
              style={{
                margin: '15px 0 5px 0',
                fontSize: '20px',
                fontWeight: 700,
                color: '#333',
                background: '#f4f6f9',
                display: 'inline-block',
                padding: '6px 20px',
                borderRadius: '20px',
                border: '1px solid #ddd',
              }}
            >
              EZFW REPORT FOR {session || 'SESSION'}
            </h2>
            <div style={{ marginTop: '8px', fontSize: '15px', color: '#555', fontWeight: 600 }}>
              DATE: <span style={{ color: '#0b2265' }}>{flightDate || 'DATE'}</span>
            </div>
          </div>

          {/* Table */}
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              color: '#1e293b',
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)',
            }}
          >
            <thead>
              <tr>
                {['REG', 'FLT NO', 'ORG', 'DES', 'ADT', 'CHD', 'INF', 'BAG', 'CGO', 'ULD', 'PMC', 'EZFW', 'STATUS'].map(
                  (col) => (
                    <th
                      key={col}
                      style={{
                        border: '1px solid #0b2265',
                        padding: '12px 10px',
                        textAlign: 'center',
                        fontSize: '14px',
                        fontWeight: 700,
                        backgroundColor: '#0b2265',
                        color: '#ffffff',
                        letterSpacing: '0.5px',
                      }}
                    >
                      {col}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {tableData.map((row, idx) => {
                const fltNum = parseInt(row.fltNo.replace(/\D/g, ''), 10);
                const rowBg = !isNaN(fltNum) && fltNum % 2 === 0 ? '#bae6fd' : '#ffffff';
                const tdStyle: React.CSSProperties = {
                  border: '1px solid #e2e8f0',
                  padding: '12px 10px',
                  textAlign: 'center',
                  fontSize: '14px',
                  fontWeight: 'bold',
                };
                return (
                  <tr key={idx} style={{ backgroundColor: rowBg }}>
                    <td style={tdStyle}>{row.reg}</td>
                    <td style={tdStyle}>{row.fltNo}</td>
                    <td style={tdStyle}>{row.origin}</td>
                    <td style={tdStyle}>{row.dest}</td>
                    <td style={tdStyle}>{row.adult}</td>
                    <td style={tdStyle}>{row.child}</td>
                    <td style={tdStyle}>{row.infant}</td>
                    <td style={tdStyle}>{row.bag}</td>
                    <td style={tdStyle}>{row.cgo}</td>
                    <td style={tdStyle}>{row.uld}</td>
                    <td style={tdStyle}>{row.pmc}</td>
                    <td
                      style={{
                        ...tdStyle,
                        color: row.isLimitCrossed ? '#ef4444' : '#1e293b',
                      }}
                    >
                      {row.ezfw}
                    </td>
                    <td style={tdStyle}>
                      {row.isLimitCrossed ? (
                        <span
                          style={{
                            backgroundColor: '#fee2e2',
                            color: '#ef4444',
                            padding: '6px 12px',
                            borderRadius: '12px',
                            fontWeight: 'bold',
                            fontSize: '13px',
                          }}
                        >
                          LIMIT CROSSED
                        </span>
                      ) : (
                        <span
                          style={{
                            backgroundColor: '#dcfce7',
                            color: '#22c55e',
                            padding: '6px 12px',
                            borderRadius: '12px',
                            fontWeight: 'bold',
                            fontSize: '13px',
                          }}
                        >
                          WITHIN LIMIT
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Footer */}
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'stretch',
              marginTop: '40px',
              width: '100%',
            }}
          >
            <div
              style={{
                background: '#fff5f5',
                color: '#c53030',
                padding: '20px',
                borderLeft: '5px solid #e11a22',
                fontWeight: 'bold',
                fontSize: '13px',
                maxWidth: '55%',
                borderRadius: '4px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <div>
                <span
                  style={{
                    fontSize: '14px',
                    color: '#e11a22',
                    display: 'block',
                    marginBottom: '5px',
                  }}
                >
                  ⚠️ Verification Alert
                </span>
                NOTE: PLEASE CROSS-CHECK WITH THE DUTY LOAD CONTROLLER FOR THE ACTUAL ZERO FUEL WEIGHT (ZFW) BEFORE DEPARTURE.
              </div>
            </div>
            <div
              style={{
                background: 'linear-gradient(135deg, #0b2265 0%, #1a365d 100%)',
                color: 'white',
                padding: '20px',
                borderRadius: '6px',
                textAlign: 'center',
                minWidth: '260px',
                boxShadow: '0 4px 10px rgba(11,34,101,0.15)',
              }}
            >
              <p
                style={{
                  margin: 0,
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '2px',
                  color: '#9bb1ff',
                }}
              >
                REPORT PREPARED BY
              </p>
              <h3
                style={{
                  margin: '8px 0 4px 0',
                  fontSize: '18px',
                  fontWeight: 800,
                  letterSpacing: '1px',
                  color: '#fff',
                }}
              >
                {officerName}
              </h3>
              <p
                style={{
                  margin: '0 0 8px 0',
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#fbbf24',
                  letterSpacing: '1px',
                }}
              >
                ID: {formattedUsbaId}
              </p>
              <div
                style={{
                  display: 'inline-block',
                  height: '1px',
                  width: '40px',
                  background: '#e11a22',
                  marginBottom: '8px',
                }}
              />
              <p
                style={{
                  margin: 0,
                  fontSize: '11px',
                  fontWeight: 600,
                  color: '#cbd5e1',
                  letterSpacing: '1px',
                }}
              >
                LOAD CONTROL OFFICER
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
