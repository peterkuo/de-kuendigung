'use strict';

// Pure calendar-date and German statutory notice-period engine (UTC-only YYYY-MM-DD math).
const DinCalc = (() => {
  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function parseIso(iso) {
    if (typeof iso !== 'string') return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
    if (!m) return null;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    if (y < 1970 || y > 2199 || mo < 1 || mo > 12) return null;
    const maxDay = daysInMonth(y, mo);
    if (d < 1 || d > maxDay) return null;
    return { y, m: mo, d };
  }

  function toIso(y, m, d) {
    return `${String(y).padStart(4, '0')}-${pad2(m)}-${pad2(d)}`;
  }

  function formatDe(iso) {
    const p = parseIso(iso);
    return p ? `${pad2(p.d)}.${pad2(p.m)}.${p.y}` : '';
  }

  function daysInMonth(y, m) {
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  function dayOfWeek(iso) {
    const p = parseIso(iso);
    if (!p) return -1;
    return new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); // 0=Sun .. 6=Sat
  }

  function addDays(iso, days) {
    const p = parseIso(iso);
    if (!p) return '';
    const dt = new Date(Date.UTC(p.y, p.m - 1, p.d + days));
    return toIso(dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate());
  }

  function diffDays(fromIso, toIsoStr) {
    const a = parseIso(fromIso);
    const b = parseIso(toIsoStr);
    if (!a || !b) return 0;
    const msA = Date.UTC(a.y, a.m - 1, a.d);
    const msB = Date.UTC(b.y, b.m - 1, b.d);
    return Math.round((msB - msA) / 86400000);
  }

  function addMonthsClamped(iso, months) {
    const p = parseIso(iso);
    if (!p) return '';
    const zeroMonth = p.y * 12 + (p.m - 1) + months;
    const ty = Math.floor(zeroMonth / 12);
    const tm = ((zeroMonth % 12) + 12) % 12 + 1;
    const td = Math.min(p.d, daysInMonth(ty, tm));
    return toIso(ty, tm, td);
  }

  function endOfMonthAfter(y, m, addM) {
    const zeroMonth = y * 12 + (m - 1) + addM;
    const ty = Math.floor(zeroMonth / 12);
    const tm = ((zeroMonth % 12) + 12) % 12 + 1;
    return toIso(ty, tm, daysInMonth(ty, tm));
  }

  // Anonymous Gregorian Easter Sunday algorithm (valid for 1900..2199).
  function easterSunday(year) {
    const a = year % 19;
    const b = Math.floor(year / 100);
    const c = year % 100;
    const d = Math.floor(b / 4);
    const e = b % 4;
    const f = Math.floor((b + 8) / 25);
    const g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4);
    const k = c % 4;
    const l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31);
    const day = ((h + l - 7 * m + 114) % 31) + 1;
    return toIso(year, month, day);
  }

  function getGermanNationalHolidays(year) {
    const easter = easterSunday(year);
    return new Set([
      `${year}-01-01`, // Neujahr
      addDays(easter, -2), // Karfreitag
      addDays(easter, 1), // Ostermontag
      `${year}-05-01`, // Tag der Arbeit
      addDays(easter, 39), // Christi Himmelfahrt
      addDays(easter, 50), // Pfingstmontag
      `${year}-10-03`, // Tag der Deutschen Einheit
      `${year}-12-25`, // 1. Weihnachtstag
      `${year}-12-26` // 2. Weihnachtstag
    ]);
  }

  // Per BGH VIII ZR 206/04, Saturdays count as Werktage; Sundays and public holidays do not.
  function isWerktag(iso, holidaySet) {
    const p = parseIso(iso);
    if (!p) return false;
    const dow = dayOfWeek(iso);
    if (dow === 0) return false;
    const holidays = holidaySet || getGermanNationalHolidays(p.y);
    return !holidays.has(iso);
  }

  function nthWerktagOfMonth(year, month, n) {
    const holidays = getGermanNationalHolidays(year);
    const max = daysInMonth(year, month);
    let count = 0;
    for (let day = 1; day <= max; day++) {
      const iso = toIso(year, month, day);
      if (isWerktag(iso, holidays)) {
        count++;
        if (count === n) return iso;
      }
    }
    return toIso(year, month, max);
  }

  function nextMonth(y, m) {
    return m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 };
  }

  function prevMonth(y, m) {
    return m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 };
  }

  function calculateDeadline(input) {
    const category = ['lease', 'gym', 'telecom', 'insurance'].includes(input?.category)
      ? input.category
      : 'lease';
    const receiptIso = parseIso(input?.receiptDate) ? input.receiptDate : toIso(2026, 12, 26);
    const rp = parseIso(receiptIso);
    const contractEndIso = parseIso(input?.contractEnd) ? input.contractEnd : '';
    const noticeMonths = input?.noticeMonths === 3 ? 3 : 1;

    if (category === 'lease') {
      const w3Current = nthWerktagOfMonth(rp.y, rp.m, 3);
      const onTimeThisMonth = receiptIso <= w3Current;
      const targetCycle = onTimeThisMonth ? { y: rp.y, m: rp.m } : nextMonth(rp.y, rp.m);
      const latestReceipt = nthWerktagOfMonth(targetCycle.y, targetCycle.m, 3);
      const terminationDate = endOfMonthAfter(targetCycle.y, targetCycle.m, 2);
      const saturdayDeadline = dayOfWeek(latestReceipt) === 6;
      const missedCurrent = !onTimeThisMonth;
      return {
        category,
        terminationDate,
        latestReceipt,
        receiptDate: receiptIso,
        daysUntilDeadline: diffDays(receiptIso, latestReceipt),
        statutoryRef: '§ 573c Abs. 1 BGB',
        ruleKey: 'ruleLease',
        statusKey: missedCurrent ? 'statusNextMonth' : 'statusOnTime',
        requiresWetSignature: true,
        saturdayDeadline,
        missedTarget: missedCurrent
      };
    }

    if (category === 'gym') {
      const months = noticeMonths;
      if (contractEndIso) {
        const deadline = addMonthsClamped(contractEndIso, -months);
        const onTime = receiptIso <= deadline;
        if (onTime) {
          return {
            category,
            terminationDate: contractEndIso,
            latestReceipt: deadline,
            receiptDate: receiptIso,
            daysUntilDeadline: diffDays(receiptIso, deadline),
            statutoryRef: '§ 309 Nr. 9 BGB',
            ruleKey: months === 3 ? 'ruleGym3' : 'ruleGym1',
            statusKey: 'statusOnTime',
            requiresWetSignature: false,
            saturdayDeadline: false,
            missedTarget: false
          };
        }
        // After initial term missed: § 309 Nr. 9 lit. b allows 1-month rolling cancellation
        const rolling = addMonthsClamped(receiptIso, months);
        const terminationDate = rolling > contractEndIso ? rolling : contractEndIso;
        return {
          category,
          terminationDate,
          latestReceipt: receiptIso,
          receiptDate: receiptIso,
          daysUntilDeadline: 0,
          statutoryRef: '§ 309 Nr. 9 BGB',
          ruleKey: months === 3 ? 'ruleGym3' : 'ruleGym1',
          statusKey: 'statusMissedTerm',
          requiresWetSignature: false,
          saturdayDeadline: false,
          missedTarget: true
        };
      }
      const terminationDate = addMonthsClamped(receiptIso, months);
      return {
        category,
        terminationDate,
        latestReceipt: receiptIso,
        receiptDate: receiptIso,
        daysUntilDeadline: 0,
        statutoryRef: '§ 309 Nr. 9 lit. b BGB',
        ruleKey: months === 3 ? 'ruleGym3' : 'ruleGym1',
        statusKey: 'statusRolling',
        requiresWetSignature: false,
        saturdayDeadline: false,
        missedTarget: false
      };
    }

    if (category === 'telecom') {
      if (contractEndIso) {
        const deadline = addMonthsClamped(contractEndIso, -1);
        if (receiptIso <= deadline) {
          return {
            category,
            terminationDate: contractEndIso,
            latestReceipt: deadline,
            receiptDate: receiptIso,
            daysUntilDeadline: diffDays(receiptIso, deadline),
            statutoryRef: '§ 56 Abs. 3 TKG',
            ruleKey: 'ruleTelecom',
            statusKey: 'statusOnTime',
            requiresWetSignature: false,
            saturdayDeadline: false,
            missedTarget: false
          };
        }
        const rolling = addMonthsClamped(receiptIso, 1);
        const terminationDate = rolling > contractEndIso ? rolling : contractEndIso;
        return {
          category,
          terminationDate,
          latestReceipt: receiptIso,
          receiptDate: receiptIso,
          daysUntilDeadline: 0,
          statutoryRef: '§ 56 Abs. 3 TKG',
          ruleKey: 'ruleTelecom',
          statusKey: 'statusMissedTerm',
          requiresWetSignature: false,
          saturdayDeadline: false,
          missedTarget: true
        };
      }
      return {
        category,
        terminationDate: addMonthsClamped(receiptIso, 1),
        latestReceipt: receiptIso,
        receiptDate: receiptIso,
        daysUntilDeadline: 0,
        statutoryRef: '§ 56 Abs. 3 TKG',
        ruleKey: 'ruleTelecom',
        statusKey: 'statusRolling',
        requiresWetSignature: false,
        saturdayDeadline: false,
        missedTarget: false
      };
    }

    // Insurance (§ 11 VVG): 3 months (standard) or 1 month (e.g. Kfz 30.11.) before expiry
    const insMonths = noticeMonths;
    const baseExpiry = contractEndIso || `${rp.y}-12-31`;
    let targetExpiry = baseExpiry;
    let deadline = addMonthsClamped(targetExpiry, -insMonths);
    let missed = false;
    if (receiptIso > deadline) {
      missed = true;
      const ep = parseIso(baseExpiry);
      // Advance by 1 insurance year until receipt <= deadline (or 1 year if far past)
      let y = ep.y;
      while (receiptIso > deadline && y < ep.y + 10) {
        y += 1;
        const maxD = daysInMonth(y, ep.m);
        targetExpiry = toIso(y, ep.m, Math.min(ep.d, maxD));
        deadline = addMonthsClamped(targetExpiry, -insMonths);
      }
    }
    return {
      category,
      terminationDate: targetExpiry,
      latestReceipt: deadline,
      receiptDate: receiptIso,
      daysUntilDeadline: diffDays(receiptIso, deadline),
      statutoryRef: '§ 11 VVG',
      ruleKey: insMonths === 1 ? 'ruleInsurance1' : 'ruleInsurance3',
      statusKey: missed ? 'statusNextYear' : 'statusOnTime',
      requiresWetSignature: false,
      saturdayDeadline: false,
      missedTarget: missed
    };
  }

  return {
    parseIso,
    toIso,
    formatDe,
    daysInMonth,
    dayOfWeek,
    addDays,
    diffDays,
    addMonthsClamped,
    easterSunday,
    getGermanNationalHolidays,
    isWerktag,
    nthWerktagOfMonth,
    calculateDeadline
  };
})();

if (typeof module !== 'undefined') module.exports = DinCalc;
