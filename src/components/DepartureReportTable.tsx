import React from 'react';
import { FlightFormData, UserInfo } from '../types';
import { formatDate, getRegistrationDetails } from '../data/aviationData';

interface Props {
  data: FlightFormData;
  user: UserInfo;
  mode: 'intl' | 'dom';
}

export const DepartureReportTable: React.FC<Props> = ({ data, user, mode }) => {
  const regDetails = getRegistrationDetails(data.acRegSuffix);
  const formattedDate = data.date ? formatDate(data.date, 'LONG').toUpperCase() : 'N/A';
  const flightNo = `BS-${data.flightNoSuffix || 'XXX'}`;
  const routeParts = (data.route || '').split('-');
  const origin = (routeParts[0] || user.stationName || 'DAC').toUpperCase();
  const destination = (routeParts[1] || 'N/A').toUpperCase();

  const basePassengerString = `LOAD-${data.flightLoad || '0'}   ACTUAL-${data.paxMale || '0'}+${data.paxFemale || '0'}+${data.paxChild || '0'}+${data.paxInfant || '0'} =${data.paxTotal || '0'}+${data.paxInfant || '0'}`;
  const hasDepAdultInfantSplit = Boolean(
    (data.depOnboardAdult && data.depOnboardAdult.trim() !== '') ||
    (data.depOnboardInfant && data.depOnboardInfant.trim() !== '') ||
    (data.depJoiningAdult && data.depJoiningAdult.trim() !== '') ||
    (data.depJoiningInfant && data.depJoiningInfant.trim() !== '')
  );
  const formatInfCount = (val?: string): string => {
    const trimmed = (val || '').trim();
    if (!trimmed) return '00';
    return /^\d+$/.test(trimmed) ? String(parseInt(trimmed, 10)).padStart(2, '0') : trimmed;
  };
  const hasLegacyDepPaxSplit = Boolean(
    (data.depOnboardPax && data.depOnboardPax.trim() !== '') ||
    (data.depJoiningPax && data.depJoiningPax.trim() !== '')
  );
  const passengerString = hasDepAdultInfantSplit
    ? `${basePassengerString}\u00A0 // ONBOARD=${data.depOnboardAdult?.trim() || '0'}+${formatInfCount(data.depOnboardInfant)} JOIN=${data.depJoiningAdult?.trim() || '0'}+${formatInfCount(data.depJoiningInfant)}`
    : hasLegacyDepPaxSplit
    ? `${basePassengerString}\u00A0 // ONBOARD=${data.depOnboardPax?.trim() || '0'} JOIN=${data.depJoiningPax?.trim() || '0'}`
    : basePassengerString;
  const bagMailCgoString = `BAG: ${data.baggagePcs || '0'} PCS/${data.baggageWeight || '0'} KGS   MAIL: ${(data.mail || '0').toUpperCase()}   CGO: ${data.cargoPcs || '0'} PCS/${data.cargoWeight || '0'} KGS`;

  // Helper: treat empty, '0', '00', 'NIL', 'N/A' as empty
  const isZeroOrEmpty = (val?: string): boolean => {
    if (!val) return true;
    const trimmed = val.trim().toUpperCase();
    if (trimmed === '' || trimmed === 'NIL' || trimmed === 'N/A' || trimmed === '-') return true;
    if (/^0+$/.test(trimmed)) return true;
    return false;
  };

  const specialHandlingParts: string[] = [];
  if (parseInt(data.maas || '0', 10) > 0) specialHandlingParts.push(`MAAS: ${data.maas}`);
  if (parseInt(data.umPax || '0', 10) > 0) {
    const umSeatStr = !isZeroOrEmpty(data.umPaxSeat) ? ` (${data.umPaxSeat!.trim().toUpperCase()})` : '';
    specialHandlingParts.push(`UM: ${data.umPax}${umSeatStr}`);
  }
  if (parseInt(data.vip || '0', 10) > 0) specialHandlingParts.push(`VIP: ${data.vip}`);
  if (parseInt(data.cip || '0', 10) > 0) specialHandlingParts.push(`CIP: ${data.cip}`);
  const specialHandlingOutput = specialHandlingParts.length > 0 ? specialHandlingParts.join(' / ').toUpperCase() : 'NIL';

  const offloadParts: string[] = [];
  if (parseInt(data.gateNoShow || '0', 10) > 0) offloadParts.push(`GATE NO SHOW ${data.gateNoShow}`);
  if (parseInt(data.selfOffload || '0', 10) > 0) offloadParts.push(`SELF OFF ${data.selfOffload}`);
  if (mode === 'intl') {
    if (parseInt(data.refused || '0', 10) > 0) offloadParts.push(`REFUSED ${data.refused}`);
    if (parseInt(data.immigrationOff || '0', 10) > 0) offloadParts.push(`IMMI OFF ${data.immigrationOff}`);
  }
  const offloadString = offloadParts.length > 0 ? offloadParts.join(', ').toUpperCase() : 'NIL';

  // NOSHOW: Combine Counter Noshow figure and Noshow PNR if present
  const hasCounterNoshow = !isZeroOrEmpty(data.counterNoshow);
  const hasNoshowPnr = !isZeroOrEmpty(data.noshowPnr);
  const counterNoshowFormatted = hasCounterNoshow
    ? !isNaN(parseInt(data.counterNoshow, 10))
      ? String(parseInt(data.counterNoshow, 10)).padStart(2, '0')
      : data.counterNoshow.trim().toUpperCase()
    : '';
  const noshowPnrFormatted = hasNoshowPnr ? (data.noshowPnr || '').trim().toUpperCase() : '';

  const noshowValue =
    hasCounterNoshow && hasNoshowPnr
      ? `${counterNoshowFormatted} (${noshowPnrFormatted})`
      : hasCounterNoshow
      ? counterNoshowFormatted
      : hasNoshowPnr
      ? noshowPnrFormatted
      : 'NIL';

  const hasGoshow = !isZeroOrEmpty(data.goshowPax);
  const goshowNum = parseInt(data.goshowPax || '', 10);
  const goshowFormatted = hasGoshow
    ? !isNaN(goshowNum) && goshowNum > 0
      ? String(goshowNum).padStart(2, '0')
      : (data.goshowPax || '').trim().toUpperCase()
    : '';
  const noshowDisplayRow = hasGoshow
    ? `NOSHOW-${noshowValue}\u00A0\u00A0GOSHOW-${goshowFormatted}`
    : noshowValue;

  const fireArmsNum = parseInt(data.fireArms, 10);
  const hasFireArmsVal = (!isNaN(fireArmsNum) && fireArmsNum > 0) || !isZeroOrEmpty(data.fireArms);
  const fireArmsSeatStr = !isZeroOrEmpty(data.fireArmsSeat)
    ? ` (${data.fireArmsSeat!.trim().toUpperCase()})`
    : '';
  const fireArmsValue = hasFireArmsVal
    ? `${!isNaN(fireArmsNum) ? String(fireArmsNum).padStart(2, '0') : data.fireArms.trim().toUpperCase()}${fireArmsSeatStr}`
    : 'NIL';

  const hasAvi = !isZeroOrEmpty(data.avi);
  const aviNum = parseInt(data.avi || '', 10);
  const aviFormatted = hasAvi
    ? !isNaN(aviNum) && aviNum > 0
      ? String(aviNum).padStart(2, '0')
      : (data.avi || '').trim().toUpperCase()
    : '';
  const fireArmsDisplayRow = hasAvi
    ? `FIRE ARMS-${fireArmsValue}\u00A0\u00A0AVI-${aviFormatted}`
    : fireArmsValue;

  const hasRushBag = !isZeroOrEmpty(data.rushBag);
  const rushBagNum = parseInt(data.rushBag || '', 10);
  const rushBagFormatted = hasRushBag
    ? !isNaN(rushBagNum) && rushBagNum > 0
      ? String(rushBagNum).padStart(2, '0')
      : (data.rushBag || '').trim().toUpperCase()
    : '';
  const checkInStaffValue = (data.checkInStaff || data.checkInStuff || 'N/A').toUpperCase();
  const rampOfficerValue = (data.rampOfficer || data.loadingStuff || 'N/A').toUpperCase();
  const loadControllerValue = (data.loadController || 'N/A').toUpperCase();
  const paxHandlingValue = (data.paxHandling || 'N/A').toUpperCase();

  return (
    <div className="w-full flex justify-center py-2 print:block print:py-0 uppercase">
      {/* Actual A4 Sized Container Preview (210mm x 297mm proportions) */}
      <div
        id="printable-right-table"
        className="w-full max-w-[210mm] min-h-[297mm] print:min-h-0 print:max-w-none bg-white text-black p-8 md:p-10 print:p-0 font-serif border border-neutral-300 print:border-0 rounded print:rounded-none shadow-2xl print:shadow-none relative uppercase"
        style={{
          fontFamily: "'Bookman Old Style', 'Times New Roman', serif",
          boxSizing: 'border-box',
        }}
      >
        {/* Header */}
        <div className="text-center mb-5 print:mb-4">
          <h2 className="text-3xl print:text-[24pt] font-extrabold tracking-widest m-0 uppercase text-black">
            US-BANGLA AIRLINES
          </h2>
          <h3 className="text-lg print:text-[13.5pt] font-bold border-b-2 border-black pb-1.5 mt-1 tracking-wider uppercase text-black">
            FLIGHT DEPARTURE REPORT
          </h3>
        </div>

        {/* Departure Table */}
        <table className="w-full border-2 border-black border-collapse text-[10.5pt] text-black">
          <tbody>
            <tr className="border border-black">
              <td className="font-bold p-2 w-[35%] align-top border-r border-black">1. FLIGHT NO</td>
              <td className="p-2">: {flightNo} ({data.route || 'N/A'})</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">2. DATE</td>
              <td className="p-2">: {formattedDate}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">3. DEPARTURE TIME</td>
              <td className="p-2 leading-relaxed">
                : STD: {data.std || 'N/A'} LT &nbsp; D/C: {data.doorClosed || 'N/A'} LT &nbsp; ATD: {data.chocksOff || 'N/A'} LT &nbsp; A/B: {data.airborne || 'N/A'} LT
                <div className="text-sm print:text-[10.5pt] font-bold mt-0.5 text-black uppercase">
                  : STATUS: {(data.departureStatus || 'ON TIME').toUpperCase()}
                </div>
              </td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">4. A/C REGISTRATION</td>
              <td className="p-2">: {regDetails.display} ({(data.acType || 'N/A').toUpperCase()})</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">5. CAPTAIN</td>
              <td className="p-2">: CAPT. {(data.captain || 'N/A').toUpperCase()} ({(data.configure || 'N/A').toUpperCase()})</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">6. ORIGIN</td>
              <td className="p-2">: {origin}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">7. DESTINATION</td>
              <td className="p-2">: {destination}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">8. TOTAL PAX</td>
              <td className="p-2">: {passengerString}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">9. TOTAL BAG/MAIL/CGO</td>
              <td className="p-2">: {bagMailCgoString}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">10. CHECK IN STAFF</td>
              <td className="p-2">: {checkInStaffValue}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">11. RAMP OFFICER</td>
              <td className="p-2">: {rampOfficerValue}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">12. LOAD CONTROL</td>
              <td className="p-2">: {loadControllerValue}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">13. FUEL (UPLIFT)</td>
              <td className="p-2">: {data.fuelUplift || '0'} KGS</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">14. PAX HANDLING</td>
              <td className="p-2">: {paxHandlingValue}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">15. VIP/CIP/MAAS/UM</td>
              <td className="p-2">: {specialHandlingOutput}</td>
            </tr>
            {/* FIRE ARMS */}
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">16. FIRE ARMS</td>
              <td className="p-2">: {fireArmsDisplayRow}</td>
            </tr>
            {/* NOSHOW */}
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">17. NOSHOW</td>
              <td
                className={`p-2 ${
                  noshowValue !== 'NIL' || hasGoshow ? 'text-red-600 font-bold' : ''
                }`}
              >
                : {noshowDisplayRow}
              </td>
            </tr>
            {/* REMARKS */}
            <tr className="border border-black">
              <td className="font-bold p-2 align-top border-r border-black">18. REMARKS</td>
              <td className="p-2 leading-relaxed">
                : &bull; OFFLOAD: {offloadString}
                {hasRushBag && (
                  <div className="mt-0.5 font-semibold text-black uppercase">
                    : &bull; RUSH BAG: {rushBagFormatted}
                  </div>
                )}
                {data.remarks && data.remarks.trim() && (
                  <div className="mt-0.5 font-semibold text-black uppercase">
                    : {data.remarks.trim().toUpperCase()}
                  </div>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Footer Signatures */}
        <table className="w-full border-2 border-black border-collapse mt-6 print:mt-5 text-[10.5pt] text-black">
          <tbody>
            <tr className="border border-black">
              <td className="font-bold p-2.5 w-[35%] border-r border-black">PREPARED BY</td>
              <td className="p-2.5">: {user.userName.toUpperCase() || 'N/A'}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2.5 border-r border-black">STAFF ID</td>
              <td className="p-2.5">: USBA-{user.usbaId.toUpperCase() || 'N/A'}</td>
            </tr>
            <tr className="border border-black">
              <td className="font-bold p-2.5 h-14 print:h-12 align-middle border-r border-black">SIGNATURE</td>
              <td className="p-2.5 align-middle">:</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
