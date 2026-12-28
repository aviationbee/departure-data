import { FlightFormData, UserInfo } from '../types';
import { formatDate, getRegistrationDetails, getSeatConfig } from '../data/aviationData';

export function generateFlightDepartureMessage(
  data: FlightFormData,
  user: UserInfo,
  mode: 'intl' | 'dom' | 'ldm'
): string {
  const regDetails = getRegistrationDetails(data.acRegSuffix);
  const flightNo = `BS-${data.flightNoSuffix || 'XXX'}`;
  const timeUnit = mode === 'ldm' ? 'UTC' : 'LT';

  const dateStr = data.date || 'N/A';
  const route = data.route || 'N/A';
  const acReg = regDetails.display;
  const acType = data.acType || 'N/A';
  const captain = data.captain || 'N/A';
  const configure = data.configure || 'N/A';

  const isOutstation = (user.stationName || 'DAC').trim().toUpperCase() !== 'DAC';
  const sta = data.sta ? `${data.sta} ${timeUnit}` : 'N/A';
  const chocksOn = data.chocksOn ? `${data.chocksOn} ${timeUnit}` : 'N/A';
  const doorOpen = data.doorOpen ? `${data.doorOpen} ${timeUnit}` : 'N/A';
  const arrivalStatus = data.arrivalStatus || 'FLIGHT ON TIME ARRIVED';

  const std = data.std ? `${data.std} ${timeUnit}` : 'N/A';
  const doorClosed = data.doorClosed ? `${data.doorClosed} ${timeUnit}` : 'N/A';
  const chocksOff = data.chocksOff ? `${data.chocksOff} ${timeUnit}` : 'N/A';
  const airborne = data.airborne ? `${data.airborne} ${timeUnit}` : 'N/A';
  const departureStatus = data.departureStatus || 'ON TIME';
  const fuelUplift = data.fuelUplift || '0';

  const arrivalTextSection = isOutstation
    ? `STA: ${sta}
C/ON: ${chocksOn}
DOOR OPEN: ${doorOpen}
ARRIVAL STATUS: ${arrivalStatus}
`
    : '';

  let loadSummarySection = '';
  if (mode === 'ldm') {
    loadSummarySection = `PASSENGERS: AS PER SYSTEM
BAGGAGE: ${data.baggageWeight || '0'} KG / ${data.baggagePcs || '0'} PCS / COM NO ${data.baggageComNo || 'N/A'}
CREW BAG: ${data.crewBagPcs || '0'} PCS / COM NO ${data.crewBagComNo || 'N/A'}
CARGO: ${data.cargoWeight || '0'} KG / ${data.cargoPcs || '0'} PCS / COM NO ${data.cargoComNo || 'N/A'}
MAIL: ${data.mail || '0'}
UNDER LOAD: ${data.paxHandling || 'N/A'}`;
  } else {
    loadSummarySection = `PASSENGERS: AS PER SYSTEM
BAGGAGE: ${data.baggageWeight || '0'} KG / ${data.baggagePcs || '0'} PCS
CARGO: ${data.cargoWeight || '0'} KG / ${data.cargoPcs || '0'} PCS
MAIL: ${data.mail || '0'}`;
  }

  let paxHandlingSection = '';
  if (mode === 'dom') {
    paxHandlingSection = `COUNTER NOSHOW: ${data.counterNoshow || '0'}
GATE NO SHOW: ${data.gateNoShow || '0'}
SELF OFFLOAD: ${data.selfOffload || '0'}`;
  } else {
    paxHandlingSection = `COUNTER NOSHOW: ${data.counterNoshow || '0'}
GATE NO SHOW: ${data.gateNoShow || '0'}
SELF OFFLOAD: ${data.selfOffload || '0'}
REFUSED: ${data.refused || '0'}
IMMIGRATION OFF: ${data.immigrationOff || '0'}
IMMIGRATION NOT FACE: ${data.immigrationNotFace || '0'}
CUSTOM OFF: ${data.customOff || '0'}`;
  }

  let specialHandlingSection = '';
  if (mode === 'ldm') {
    specialHandlingSection = `MAAS: ${data.maas || '0'}
UM PAX: ${data.umPax || '0'}
WCHR: ${data.wchrFig || '0'} (${data.wchrSeat || 'N/A'})
WCHC: ${data.wchcFig || '0'} (${data.wchcSeat || 'N/A'})`;
  } else {
    specialHandlingSection = `VIP: ${data.vip || '0'}
CIP: ${data.cip || '0'}
MAAS: ${data.maas || '0'}
UM PAX: ${data.umPax || '0'}
FIRE ARMS: ${data.fireArms || 'NIL'}
WCHR: ${data.wchrFig || '0'} (${data.wchrSeat || 'N/A'})
WCHC: ${data.wchcFig || '0'} (${data.wchcSeat || 'N/A'})`;
  }

  return `FLIGHT DEPARTURE MESSAGE
--------------------------------------
DATE: ${dateStr}
FLIGHT NO: ${flightNo} (${route})
A/C REG: ${acReg}
A/C TYPE: ${acType}
CAPTAIN: ${captain}
CONFIGURE: ${configure}

FLIGHT OPERATIONS SUMMARY
--------------------------------------
${arrivalTextSection}STD: ${std}
DOOR CLOSED: ${doorClosed}
CHOCKS OFF: ${chocksOff}
AIRBORNE: ${airborne}
DEPARTURE STATUS: ${departureStatus}
FUEL UPLIFT: ${fuelUplift} KG

LOAD SUMMARY
--------------------------------------
${loadSummarySection}

PASSENGER HANDLING DETAILS
--------------------------------------
${paxHandlingSection}

SPECIAL HANDLING
--------------------------------------
${specialHandlingSection}

DUTY PERSONNEL:
--------------------------------------
RAMP OFFICER: ${(data.rampOfficer || data.loadingStuff || 'N/A').toUpperCase()}
CHECK IN STAFF: ${(data.checkInStaff || data.checkInStuff || 'N/A').toUpperCase()}
LOAD CONTROLLER: ${(data.loadController || 'N/A').toUpperCase()}

NOSHOW PNR:
--------------------------------------
${(data.noshowPnr || 'NIL').toUpperCase()}

REMARKS:
--------------------------------------
${(data.remarks || 'NIL').toUpperCase()}

--------------------------------------
PREPARED BY:
NAME: ${user.userName.toUpperCase() || 'N/A'}
ID: ${user.usbaId.toUpperCase() || 'N/A'}
STATION: ${user.stationName.toUpperCase() || 'DHAKA'}`;
}

export function generateLdmForDestination(data: FlightFormData, user: UserInfo): string {
  const destination = (data.route.split('-')[1] || '').toUpperCase();
  const regDetails = getRegistrationDetails(data.acRegSuffix);
  const regLdm = regDetails.ldm;

  const dynamicRegards = `REGARDS,
______________________________
${(user.userName || 'N/A').toUpperCase()}
LOAD CONTROL OFFICER II
USBA-${(user.usbaId || 'N/A').toUpperCase()} II DAC APT II`;

  const bagW = parseInt(data.baggageWeight, 10) || 0;
  const cgoW = parseInt(data.cargoWeight, 10) || 0;
  const totalLoad = bagW + cgoW;

  const isAirbus = (data.acType || '').toUpperCase().includes('AIRBUS');
  const isAtr = (data.acType || '').toUpperCase().includes('ATR');

  const dist = data.dist || {};
  const dist1 = isAirbus ? (dist.a1 || '0') : (dist.b1 || '0');
  const dist2 = isAirbus ? (dist.a2 || '0') : (dist.b2 || '0');
  const dist3 = isAirbus ? (dist.a3 || '0') : (dist.b3 || '0');
  const dist4 = isAirbus ? (dist.a4 || '0') : (dist.b4 || '0');
  const dist5 = isAirbus ? (dist.a5 || '0') : '0';
  const dist11 = dist.cpt11 || '0';
  const dist12 = dist.cpt12 || '0';
  const dist13 = dist.cpt13 || '0';
  const dist41 = dist.cpt41 || '0';
  const dist42 = dist.cpt42 || '0';
  const dist43 = dist.cpt43 || '0';

  const cleanRegForConfig = regLdm
    .replace(/^S2/, '')
    .replace(/^PK/, '')
    .replace(/^9H/, '')
    .replace(/^TC/, '');
  const isTc737 = ['SPR', 'SPH'].includes(cleanRegForConfig);
  const is9hA320 = ['SWD', 'SWE'].includes(cleanRegForConfig);
  const seatConfig = getSeatConfig(cleanRegForConfig || data.acRegSuffix);

  const siLines: string[] = [];

  let crewBagSiLine = '';
  const crewPcs = parseInt(data.crewBagPcs || '0', 10);
  if (crewPcs > 0 && data.crewBagComNo && data.crewBagComNo !== 'N/A') {
    crewBagSiLine = `SI CREWBAG :${String(crewPcs).padStart(2, '0')}/C${data.crewBagComNo}`;
  }

  let comailSiLine = '';
  const mailPcs = parseInt((data.mail || '').replace(/\D/g, ''), 10);
  if (!isNaN(mailPcs) && mailPcs > 0) {
    if (mailPcs === 1) {
      comailSiLine = `SI COMAIL: ${String(mailPcs).padStart(2, '0')} PC`;
    } else {
      comailSiLine = `SI COMAIL: ${String(mailPcs).padStart(2, '0')} PCS`;
    }
  }

  const siWcLines: string[] = [];
  const wchrFigNum = parseInt(data.wchrFig || '0', 10);
  if (wchrFigNum > 0 && data.wchrSeat && data.wchrSeat !== 'N/A') {
    siWcLines.push(`SI WCHR: ${String(wchrFigNum).padStart(2, '0')} (${data.wchrSeat})`);
  }
  const wchcFigNum = parseInt(data.wchcFig || '0', 10);
  if (wchcFigNum > 0 && data.wchcSeat && data.wchcSeat !== 'N/A') {
    siWcLines.push(`SI WCHC: ${String(wchcFigNum).padStart(2, '0')} (${data.wchcSeat})`);
  }
  const wcSiString = siWcLines.join('\n');

  let ldm = '';

  switch (destination) {
    case 'DOH': {
      if (regLdm.includes('AL')) {
        const bagComsDoh = (data.baggageComNo || '').split(/[\s,+/&]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);
        const cgoComsDoh = (data.cargoComNo || '').split(/[\s,+/&]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);

        const getCptLineDoh = (cptNum: number, weight?: string) => {
          const sNum = String(cptNum);
          const hasBag = bagComsDoh.includes(sNum) || bagComsDoh.includes(`C${sNum}`) || bagComsDoh.includes(`CPT${sNum}`);
          const hasCgo = cgoComsDoh.includes(sNum) || cgoComsDoh.includes(`C${sNum}`) || cgoComsDoh.includes(`CPT${sNum}`);
          if (hasBag && hasCgo) return 'BAG/CGO BY';
          if (hasBag) return 'BAG BY';
          if (hasCgo) return 'CGO BY';
          if (parseInt(weight || '0', 10) > 0) return 'EMPTY ULD';
          return 'NIL';
        };

        ldm = `LDM\nBS${data.flightNoSuffix}/${formatDate(data.date, 'DDMONYY')}.${regLdm}.${seatConfig}.${data.configure}\n` +
          `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}.1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}.5/${dist5}.PAX.00/${data.paxTotal || '000'}.PAD/0/0\n` +
          `CPT1- ${getCptLineDoh(1, dist1)}\n` +
          `CPT2- ${getCptLineDoh(2, dist2)}\n` +
          `CPT3- ${getCptLineDoh(3, dist3)}\n` +
          `CPT4- ${getCptLineDoh(4, dist4)}\n` +
          `CPT5- ${getCptLineDoh(5, dist5)}\n\n` +
          `${destination} FRE 0 POS 0 BAG ${data.baggagePcs || '0'} PCS /${data.baggageWeight || '0'} KGS EQP 0 TRA 0\n` +
          `${destination} FRE 0 POS 0 CGO ${data.cargoPcs || '0'} PCS/ ${data.cargoWeight || '0'} KGS EQP 0 TRA 0\n`;
      } else if (isTc737) {
        ldm = `LDM\nBS${data.flightNoSuffix}/${formatDate(data.date, 'DDMONYY')}.${regLdm}.${seatConfig}.${data.configure}\n` +
          `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}.11/${dist11}.12/${dist12}.13/${dist13}.41/${dist41}.42/${dist42}.43/${dist43}.PAX.00/${data.paxTotal || '000'}.PAD/0/0\n` +
          `CPT11- ${parseInt(dist11, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n` +
          `CPT12- ${parseInt(dist12, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n` +
          `CPT13- ${parseInt(dist13, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n` +
          `CPT41- ${parseInt(dist41, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n` +
          `CPT42- ${parseInt(dist42, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n` +
          `CPT43- ${parseInt(dist43, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n\n` +
          `${destination} FRE 0 POS 0 BAG ${data.baggagePcs || '0'} PCS /${data.baggageWeight || '0'} KGS EQP 0 TRA 0\n` +
          `${destination} FRE 0 POS 0 CGO ${data.cargoPcs || '0'} PCS/ ${data.cargoWeight || '0'} KGS EQP 0 TRA 0\n`;
      } else if (is9hA320) {
        ldm = `LDM\nBS${data.flightNoSuffix}/${formatDate(data.date, 'DDMONYY')}.${regLdm}.${seatConfig}.${data.configure}\n` +
          `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}.1/${dist1}.3/${dist3}.4/${dist4}.5/${dist5}.PAX.00/${data.paxTotal || '000'}.PAD/0/0\n` +
          `CPT1- ${parseInt(dist1, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n` +
          `CPT3- ${parseInt(dist3, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n` +
          `CPT4- ${parseInt(dist4, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n` +
          `CPT5- ${parseInt(dist5, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n\n` +
          `${destination} FRE 0 POS 0 BAG ${data.baggagePcs || '0'} PCS /${data.baggageWeight || '0'} KGS EQP 0 TRA 0\n` +
          `${destination} FRE 0 POS 0 CGO ${data.cargoPcs || '0'} PCS/ ${data.cargoWeight || '0'} KGS EQP 0 TRA 0\n`;
      } else {
        ldm = `LDM\nBS${data.flightNoSuffix}/${formatDate(data.date, 'DDMONYY')}.${regLdm}.${seatConfig}.${data.configure}\n` +
          `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}.1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}.PAX.00/${data.paxTotal || '000'}.PAD/0/0\n` +
          `CPT1- ${parseInt(dist1, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n` +
          `CPT2- BAG BY\n` +
          `CPT3- BAG BY\n` +
          `CPT4- ${parseInt(dist4, 10) > 0 ? 'BAG/CGO BY' : 'NIL'}\n\n` +
          `${destination} FRE 0 POS 0 BAG ${data.baggagePcs || '0'} PCS /${data.baggageWeight || '0'} KGS EQP 0 TRA 0\n` +
          `${destination} FRE 0 POS 0 CGO ${data.cargoPcs || '0'} PCS/ ${data.cargoWeight || '0'} KGS EQP 0 TRA 0\n`;
      }

      if (crewBagSiLine) siLines.push(crewBagSiLine);
      if (wcSiString) siLines.push(wcSiString);
      if (comailSiLine) siLines.push(comailSiLine);
      if (siLines.length > 0) ldm += `\n${siLines.join('\n')}`;
      ldm += `\n\n\nEND\n\n\n${dynamicRegards}`;
      break;
    }

    case 'SHJ':
    case 'DXB':
    case 'AUH': {
      const pad2 = (val: string | number) => {
        const n = parseInt(String(val || 0), 10);
        if (isNaN(n) || n === 0) return '00';
        return n < 10 ? String(n).padStart(2, '0') : String(n);
      };
      const mStr = data.paxMale || '00';
      const fStr = data.paxFemale || '00';
      const cStr = pad2(data.paxChild);
      const iStr = pad2(data.paxInfant);

      const holdDists = isTc737
        ? `11/${dist11}.12/${dist12}.13/${dist13}.41/${dist41}.42/${dist42}.43/${dist43}.`
        : is9hA320
        ? `1/${dist1}.3/${dist3}.4/${dist4}.5/${dist5}.`
        : isAirbus
        ? `1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}.5/${dist5}.`
        : `1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}.`;

      ldm = `LDM\nBS${data.flightNoSuffix}/${formatDate(data.date, 'DDMON')}.${regLdm}.${seatConfig}.${data.configure}\n` +
        `-${destination}.${mStr}/${fStr}/${cStr}/${iStr}.T.${totalLoad}.${holdDists}PAX/0/${data.paxTotal || '0'}.PAD/0/0\n\n`;

      const bComs = (data.baggageComNo || '').split(/[\s,+/&]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);
      const cComs = (data.cargoComNo || '').split(/[\s,+/&]+/).map((s) => s.trim().toUpperCase()).filter(Boolean);

      const getCptLine = (cptNum: number, weight?: string) => {
        const sNum = String(cptNum);
        const hasBag = bComs.includes(sNum) || bComs.includes(`C${sNum}`) || bComs.includes(`CPT${sNum}`);
        const hasCgo = cComs.includes(sNum) || cComs.includes(`C${sNum}`) || cComs.includes(`CPT${sNum}`);
        if (hasBag && hasCgo) return `CPT${cptNum}- BAG+CGO BY`;
        if (hasBag) return `CPT${cptNum}- BAG BY`;
        if (hasCgo) return `CPT${cptNum}- CGO BY`;

        const distVal = parseInt(weight || '0', 10);
        if (isAirbus && distVal > 0) {
          return `CPT${cptNum}- EMPTY ULD`;
        }

        return `CPT${cptNum}- NIL`;
      };

      const cptLines: string[] = [];
      if (isTc737) {
        cptLines.push(getCptLine(11, dist11));
        cptLines.push(getCptLine(12, dist12));
        cptLines.push(getCptLine(13, dist13));
        cptLines.push(getCptLine(41, dist41));
        cptLines.push(getCptLine(42, dist42));
        cptLines.push(getCptLine(43, dist43));
      } else if (is9hA320) {
        cptLines.push(getCptLine(1, dist1));
        cptLines.push(getCptLine(3, dist3));
        cptLines.push(getCptLine(4, dist4));
        cptLines.push(getCptLine(5, dist5));
      } else if (isAirbus) {
        cptLines.push(getCptLine(1, dist1));
        cptLines.push(getCptLine(2, dist2));
        cptLines.push(getCptLine(3, dist3));
        cptLines.push(getCptLine(4, dist4));
        cptLines.push(getCptLine(5, dist5));
      } else {
        cptLines.push(getCptLine(1, dist1));
        cptLines.push(getCptLine(2, dist2));
        cptLines.push(getCptLine(3, dist3));
        cptLines.push(getCptLine(4, dist4));
      }
      ldm += `${cptLines.join('\n')}\n\n`;

      ldm += `${destination} C  ${data.cargoPcs || '0'}/  ${data.cargoWeight || '0'} M  0 B  ${data.baggagePcs || '0'}/  ${data.baggageWeight || '0'} O  0 T  0\n`;

      if (crewBagSiLine) ldm += `${crewBagSiLine}\n`;
      if (comailSiLine) ldm += `${comailSiLine}\n`;
      if (wcSiString) ldm += `${wcSiString}\n`;

      ldm += `\n\nEND\n\n\n${dynamicRegards}`;
      break;
    }

    case 'MCT': {
      let loadLineMct = '';
      if (isTc737) {
        loadLineMct = `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}.11/${dist11}.12/${dist12}.13/${dist13}.41/${dist41}.42/${dist42}.43/${dist43}.PAX.00/${data.paxTotal || '000'}.PAD/0/0`;
      } else if (is9hA320) {
        loadLineMct = `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}.1/${dist1}.3/${dist3}.4/${dist4}.5/${dist5}.PAX.00/${data.paxTotal || '000'}.PAD/0/0`;
      } else if (regLdm.includes('AL')) {
        loadLineMct = `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}.1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}.5/${dist5}.PAX.00/${data.paxTotal || '000'}.PAD/0/0`;
      } else {
        loadLineMct = `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}.1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}.PAX.00/${data.paxTotal || '000'}.PAD/0/0`;
      }

      ldm = `LDM\nBS${data.flightNoSuffix}/${formatDate(data.date, 'DDMON')}.${regLdm}.${seatConfig}.${data.configure}\n` +
        `${loadLineMct}\n\n` +
        `${destination} FRE 0 POS 0 BAG ${data.baggagePcs || '0'} PCS/${data.baggageWeight || '0'} KGS EQP 0 TRA 0\n` +
        `${destination} FRE 0 POS 0 CGO ${data.cargoPcs || '0'} PCS/${data.cargoWeight || '0'} KGS  EQP 0 TRA 0\n\n`;

      const maasNum = parseInt(data.maas || '0', 10);
      siLines.push(`SI: MAAS ${String(maasNum).padStart(2, '0')}`);
      if (wcSiString) siLines.push(wcSiString);
      if (crewBagSiLine) siLines.push(crewBagSiLine);
      if (comailSiLine) siLines.push(comailSiLine);
      ldm += `${siLines.join('\n')}\n`;
      ldm += `\n\n\nEND\n\n\n${dynamicRegards}`;
      break;
    }

    case 'RUH':
    case 'JED': {
      const wcLinesRuh: string[] = [];
      if (wchrFigNum > 0 && data.wchrSeat && data.wchrSeat !== 'N/A') {
        const formattedWchrSeat = data.wchrSeat.replace(/,\s*/g, '/');
        wcLinesRuh.push(`SI O/B 0 WCHR: ${String(wchrFigNum).padStart(2, '0')} SN ${formattedWchrSeat}`);
      }
      if (wchcFigNum > 0 && data.wchcSeat && data.wchcSeat !== 'N/A') {
        const formattedWchcSeat = data.wchcSeat.replace(/,\s*/g, '/');
        wcLinesRuh.push(`SI O/B 0 WCHC: ${String(wchcFigNum).padStart(2, '0')} SN ${formattedWchcSeat}`);
      }
      const wcStringRuh = wcLinesRuh.join('\n');

      const dists = isTc737
        ? `.11/${dist11}.12/${dist12}.13/${dist13}.41/${dist41}.42/${dist42}.43/${dist43}`
        : is9hA320
        ? `.1/${dist1}.3/${dist3}.4/${dist4}.5/${dist5}`
        : isAirbus
        ? `.1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}.5/${dist5}`
        : `.1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}`;

      ldm = `LDM\nBS${data.flightNoSuffix}/${formatDate(data.date, 'DD')}.${regLdm}.${seatConfig}.${data.configure}\n` +
        `-${destination}.${data.paxMale || '0'}/${data.paxFemale || '0'}/${data.paxChild || '0'}/${data.paxInfant || '0'}.T${totalLoad}${dists}.PAX/0/${data.paxTotal || '0'}.PAD/0/0\n`;
      if (wcStringRuh) {
        ldm += `${wcStringRuh}\n`;
      }
      ldm += `SI ${destination} C  ${data.cargoPcs || '0'}/  ${data.cargoWeight || '0'} M  0 B  ${data.baggagePcs || '0'}/  ${data.baggageWeight || '0'} O  0 T  0\n`;
      if (crewBagSiLine) ldm += `${crewBagSiLine}\n`;
      if (comailSiLine) ldm += `${comailSiLine}\n`;
      ldm += `\nEND\n\n\n${dynamicRegards}`;
      break;
    }

    case 'CCU': {
      if (data.baggageComNo && data.baggageComNo !== 'N/A' && parseInt(data.baggagePcs || '0', 10) > 0) {
        siLines.push(`SI: ALL BAG LDD IN C: ${data.baggageComNo} - ${data.baggagePcs} PCS/ ${data.baggageWeight} KGS.`);
      }
      if (data.cargoComNo && data.cargoComNo !== 'N/A' && parseInt(data.cargoPcs || '0', 10) > 0) {
        siLines.push(`SI: ALL CGO LDD IN C: ${data.cargoComNo} - ${data.cargoPcs} PCS/ ${data.cargoWeight} KGS`);
      }
      if (parseInt(data.maas || '0', 10) > 0) {
        siLines.push(`SI MAAS - ${String(data.maas).padStart(2, '0')}`);
      }
      if (wcSiString) siLines.push(wcSiString);
      if (crewBagSiLine) siLines.push(crewBagSiLine);
      if (comailSiLine) siLines.push(comailSiLine);

      const distsCCU = isTc737
        ? `.11/${dist11}.12/${dist12}.13/${dist13}.41/${dist41}.42/${dist42}.43/${dist43}`
        : is9hA320
        ? `.1/${dist1}.3/${dist3}.4/${dist4}.5/${dist5}`
        : isAirbus
        ? `.1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}.5/${dist5}`
        : `.1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}`;

      let loadLineCCU = '';
      if (isAtr) {
        loadLineCCU = `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}.H- FWD&AFT.\nPAX.00/${data.paxTotal || '000'}.PAD.00/00`;
      } else {
        loadLineCCU = `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}${distsCCU}.\nPAX.00/${data.paxTotal || '000'}.PAD.00/00`;
      }

      ldm = `LDM\n\nBS${data.flightNoSuffix}/${formatDate(data.date, 'DDMONYY')}.${regLdm}.${seatConfig}.${data.configure}\n` +
        `${loadLineCCU}\n\n` +
        (siLines.length > 0 ? siLines.join('\n') : '') +
        `\n\nEND\n\n\n${dynamicRegards}`;
      break;
    }

    default: {
      if (data.baggageComNo && data.baggageComNo !== 'N/A' && parseInt(data.baggagePcs || '0', 10) > 0) {
        siLines.push(`SI: ALL BAG LDD IN C: ${data.baggageComNo} - ${data.baggagePcs} PCS/ ${data.baggageWeight} KGS.`);
      }
      if (data.cargoComNo && data.cargoComNo !== 'N/A' && parseInt(data.cargoPcs || '0', 10) > 0) {
        siLines.push(`SI: ALL CGO LDD IN C: ${data.cargoComNo} - ${data.cargoPcs} PCS/ ${data.cargoWeight} KGS`);
      }
      if (parseInt(data.maas || '0', 10) > 0) {
        siLines.push(`SI MAAS - ${String(data.maas).padStart(2, '0')}`);
      }
      if (wcSiString) siLines.push(wcSiString);
      if (crewBagSiLine) siLines.push(crewBagSiLine);
      if (comailSiLine) siLines.push(comailSiLine);

      const distsDefault = isTc737
        ? `.11/${dist11}.12/${dist12}.13/${dist13}.41/${dist41}.42/${dist42}.43/${dist43}`
        : is9hA320
        ? `.1/${dist1}.3/${dist3}.4/${dist4}.5/${dist5}`
        : isAirbus
        ? `.1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}.5/${dist5}`
        : `.1/${dist1}.2/${dist2}.3/${dist3}.4/${dist4}`;

      let loadLineDefault = '';
      if (isAtr) {
        loadLineDefault = `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}.H- FWD&AFT.\nPAX.00/${data.paxTotal || '000'}.PAD.00/00`;
      } else {
        loadLineDefault = `-${destination}.${data.paxMale || '00'}/${data.paxFemale || '00'}/${data.paxChild || '00'}/${data.paxInfant || '00'}.T.${totalLoad}${distsDefault}.PAX.00/${data.paxTotal || '000'}.PAD.00/00`;
      }

      ldm = `LDM\n\nBS${data.flightNoSuffix}/${formatDate(data.date, 'DDMONYY')}.${regLdm}.${seatConfig}.${data.configure}\n` +
        `${loadLineDefault}\n\n` +
        (siLines.length > 0 ? siLines.join('\n') : '') +
        `\n\nEND\n\n\n${dynamicRegards}`;
      break;
    }
  }

  return ldm;
}

export function parseFlstMessage(rawText?: string, data?: FlightFormData): string {
  if (!rawText || !rawText.trim()) return '';

  const flightNo = data?.flightNoSuffix
    ? `BS-${data.flightNoSuffix.trim().toUpperCase()}`
    : 'BS-XXX';
  const regDisplay = data?.acRegSuffix
    ? getRegistrationDetails(data.acRegSuffix).display
    : 'S2-XXX';
  let dateStr = 'N/A';
  if (data?.date) {
    const parts = data.date.split('-');
    if (parts.length === 3) {
      const [yyyy, mm, dd] = parts;
      dateStr = `${dd}-${mm}-${yyyy.slice(-2)}`;
    } else {
      dateStr = data.date;
    }
  }

  const header = `${flightNo} PRIORITY MESSAGE\n${regDisplay}\nDATE-${dateStr}\n\n`;

  const lines = rawText.split(/\r?\n/);

  interface ParsedFlstPax {
    serial: string;
    paxName: string;
    pnr: string;
    seat: string;
    category: string;
    designation: string;
  }

  const paxList: ParsedFlstPax[] = [];
  let currentPax: ParsedFlstPax | null = null;

  const DCS_SYSTEM_META_REGEX =
    /^\s*(?:APP|DOCS|DOCO|DOCA|BAG|BAGG|FOID|FQTV|PCTC|CTCM|CTCE|EMER|SEAT|CHECKED|BOARDED|STCR)\b/i;

  for (const rawLine of lines) {
    if (!rawLine.trim()) continue;

    // Skip DCS system / APIS lines
    if (DCS_SYSTEM_META_REGEX.test(rawLine)) {
      continue;
    }

    const mainMatch = rawLine.match(/^\s*(\d+)\s+(.+)$/);
    const rest = mainMatch ? mainMatch[2] : '';
    const looksLikeFlstMain =
      Boolean(mainMatch) &&
      (/(?:ETKT|TKNE)/i.test(rest) ||
        /\b[A-Z0-9]{5,8}\/[A-Z0-9]{2}/i.test(rest) ||
        /\d+\.\d+kg/i.test(rest));

    if (looksLikeFlstMain && mainMatch) {
      if (currentPax) {
        paxList.push(currentPax);
      }

      const serial = mainMatch[1].trim();

      // Extract Pax Name (before ETKT / TKNE / 10+ digit ticket number)
      let paxName = rest;
      const nameSplit = rest.split(/\s+(?=ETKT|TKNE|\d{10,})/i);
      if (nameSplit.length > 1) {
        paxName = nameSplit[0].trim();
      } else {
        const multiSpaceSplit = rest.split(/\s{3,}/);
        paxName = multiSpaceSplit[0].trim();
      }
      // Strip any check-in sequence numbers (e.g. "114 " from "114 CRAM/PATRICK  MR")
      paxName = paxName.replace(/^\s*(?:\d+\s+)+/, '').replace(/\s{3,}/g, ' ').trim();

      // Extract PNR (e.g. 0ADPN4 from 0ADPN4/BS/BS or 0AELDQ from 0AELDQ/1B/BS)
      let pnr = '';
      let afterPnrText = rest;
      const pnrMatch = rest.match(/\b([A-Z0-9]{5,8})\/[A-Z0-9]{2}(?:\/[A-Z0-9]{2})?\b/i);
      if (pnrMatch && pnrMatch.index !== undefined) {
        pnr = pnrMatch[1].toUpperCase();
        afterPnrText = rest.slice(pnrMatch.index + pnrMatch[0].length);
      }

      // Extract Seat (e.g. 18C, 17C, 18A, 2D)
      let seat = '';
      const seatAfterExc = afterPnrText.match(/Exc\s+\d+(?:\.\d+)?\s*kg\s+([0-9]{1,3}[A-K])\b/i);
      if (seatAfterExc) {
        seat = seatAfterExc[1].toUpperCase();
      } else {
        const allSeatMatches = [...afterPnrText.matchAll(/\b([0-9]{1,3}[A-K])\b/gi)];
        if (allSeatMatches.length > 0) {
          seat = allSeatMatches[allSeatMatches.length - 1][1].toUpperCase();
        }
      }

      currentPax = {
        serial,
        paxName,
        pnr,
        seat,
        category: '',
        designation: '',
      };
    } else if (currentPax) {
      // Continuation / SSR line: e.g. "        MAAS                      Commissioner of taxes, Ministry of Finance, NBR, BD"
      const trimmedSub = rawLine.trim();
      const ssrMatch = trimmedSub.match(/^([A-Z0-9/]{2,10})(?:\s+(.*))?$/i);
      if (ssrMatch) {
        const code = ssrMatch[1].trim().toUpperCase();
        const note = (ssrMatch[2] || '').trim();
        // Ignore general tags that are not priority passenger codes
        if (!['APP', 'DOCS', 'DOCO', 'DOCA', 'BAG', 'BAGG', 'FOID', 'FQTV', 'PCTC', 'CTCM', 'CTCE', 'EMER', 'SEAT', 'CHECKED', 'BOARDED'].includes(code)) {
          if (!currentPax.category) {
            currentPax.category = code;
            currentPax.designation = note;
          } else {
            currentPax.category = `${currentPax.category}/${code}`;
            if (note) {
              currentPax.designation = currentPax.designation
                ? `${currentPax.designation}, ${note}`
                : note;
            }
          }
        }
      } else if (currentPax.designation) {
        currentPax.designation = `${currentPax.designation} ${trimmedSub}`.trim();
      }
    }
  }

  if (currentPax) {
    paxList.push(currentPax);
  }

  if (paxList.length === 0) {
    return `${header}${rawText.trim()}`;
  }

  const body = paxList
    .map((pax, idx) => {
      const num = String(idx + 1);
      const segments: string[] = [`${num}.${pax.paxName} `];
      if (pax.category) segments.push(`-${pax.category}`);
      if (pax.pnr) segments.push(`-${pax.pnr}`);
      if (pax.seat) segments.push(`-${pax.seat}`);
      if (pax.designation) segments.push(`-${pax.designation}`);
      return segments.join(' ');
    })
    .join('\n');

  return `${header}${body}`;
}
