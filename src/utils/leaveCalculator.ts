import { BankHolidayItem, PrincipalStaffLeaveItem } from '../types';

export const DEFAULT_OFFICIAL_BANK_HOLIDAYS: BankHolidayItem[] = [
  // 2025 Official Bank Holidays
  { date: '2025-01-01', name: "New Year's Day (Bank Holiday)", category: 'Bank Holiday' },
  { date: '2025-01-26', name: 'Republic Day', category: 'National' },
  { date: '2025-03-14', name: 'Holi (Bank Holiday)', category: 'Bank Holiday' },
  { date: '2025-04-14', name: 'Dr. Ambedkar Jayanti', category: 'Bank Holiday' },
  { date: '2025-04-18', name: 'Good Friday', category: 'Bank Holiday' },
  { date: '2025-05-01', name: 'Maharashtra Day / May Day', category: 'Bank Holiday' },
  { date: '2025-08-15', name: 'Independence Day', category: 'National' },
  { date: '2025-10-02', name: 'Gandhi Jayanti & Dussehra', category: 'National' },
  { date: '2025-10-20', name: 'Diwali (Laxmi Puja)', category: 'Bank Holiday' },
  { date: '2025-11-05', name: 'Guru Nanak Jayanti', category: 'Bank Holiday' },
  { date: '2025-12-25', name: 'Christmas Day', category: 'Bank Holiday' },

  // 2026 Official Bank Holidays
  { date: '2026-01-01', name: "New Year's Day (Bank Holiday)", category: 'Bank Holiday' },
  { date: '2026-01-26', name: 'Republic Day', category: 'National' },
  { date: '2026-03-04', name: 'Holi (Bank Holiday)', category: 'Bank Holiday' },
  { date: '2026-04-03', name: 'Good Friday', category: 'Bank Holiday' },
  { date: '2026-04-14', name: 'Dr. Ambedkar Jayanti', category: 'Bank Holiday' },
  { date: '2026-05-01', name: 'Maharashtra Day / May Day', category: 'Bank Holiday' },
  { date: '2026-08-15', name: 'Independence Day', category: 'National' },
  { date: '2026-10-02', name: 'Gandhi Jayanti', category: 'National' },
  { date: '2026-10-20', name: 'Dussehra (Vijayadashami)', category: 'Bank Holiday' },
  { date: '2026-11-08', name: 'Diwali (Laxmi Puja)', category: 'Bank Holiday' },
  { date: '2026-12-25', name: 'Christmas Day', category: 'Bank Holiday' },
];

export interface LeaveDayDetail {
  date: string; // YYYY-MM-DD
  label: string; // e.g. Dec 05
  dayShort: string; // Sun, Mon, ..., Sat
  status: 'WORKING' | 'SATURDAY_WORKING' | 'SUNDAY_EXCLUDED' | 'BANK_HOLIDAY_EXCLUDED';
  holidayName?: string;
}

export interface LeaveCalculationResult {
  isValid: boolean;
  error?: string;
  startDate: string;
  endDate: string;
  totalCalendarDays: number;
  excludedSundays: number;
  excludedSundayDates: string[];
  excludedBankHolidays: number;
  excludedHolidayItems: { date: string; name: string; overlapsSunday: boolean }[];
  countedSaturdays: number;
  deductedLeaveDays: number;
  formattedDuration: string;
  dayBreakdown: LeaveDayDetail[];
}

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

const DAY_NAMES_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const parseIsoDateUtc = (iso: string): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
};

const toIsoDateUtc = (dt: Date): string => {
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const formatShortIsoDate = (iso: string, includeYear = false): string => {
  const dt = parseIsoDateUtc(iso);
  if (!dt) return iso;
  const mon = MONTH_NAMES_SHORT[dt.getUTCMonth()];
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return includeYear ? `${mon} ${day}, ${dt.getUTCFullYear()}` : `${mon} ${day}`;
};

/**
 * Calculates CASPA School OS leave days by excluding ONLY Sundays and
 * configured official bank holidays.
 * - Excludes Sundays (dayOfWeek === 0).
 * - Excludes configured official bank holidays.
 * - Counts Saturdays as working days (unless that date is an official bank holiday).
 * - Counts all other weekdays as working days.
 * - Includes both startDate and endDate in the calculation.
 */
export const calculateLeaveDays = (
  startDateStr: string,
  endDateStr: string,
  bankHolidays: BankHolidayItem[] = DEFAULT_OFFICIAL_BANK_HOLIDAYS
): LeaveCalculationResult => {
  const start = parseIsoDateUtc(startDateStr);
  const end = parseIsoDateUtc(endDateStr);

  if (!start || !end) {
    return {
      isValid: false,
      error: 'Please select valid start and end dates.',
      startDate: startDateStr,
      endDate: endDateStr,
      totalCalendarDays: 0,
      excludedSundays: 0,
      excludedSundayDates: [],
      excludedBankHolidays: 0,
      excludedHolidayItems: [],
      countedSaturdays: 0,
      deductedLeaveDays: 0,
      formattedDuration: '',
      dayBreakdown: [],
    };
  }

  if (start.getTime() > end.getTime()) {
    return {
      isValid: false,
      error: 'End date must be on or after the start date.',
      startDate: startDateStr,
      endDate: endDateStr,
      totalCalendarDays: 0,
      excludedSundays: 0,
      excludedSundayDates: [],
      excludedBankHolidays: 0,
      excludedHolidayItems: [],
      countedSaturdays: 0,
      deductedLeaveDays: 0,
      formattedDuration: '',
      dayBreakdown: [],
    };
  }

  const holidayMap = new Map<string, BankHolidayItem>();
  for (const h of bankHolidays) {
    holidayMap.set(h.date, h);
  }

  const cursor = new Date(start.getTime());
  let totalCalendarDays = 0;
  let excludedSundays = 0;
  const excludedSundayDates: string[] = [];
  let excludedBankHolidays = 0;
  const excludedHolidayItems: { date: string; name: string; overlapsSunday: boolean }[] = [];
  let countedSaturdays = 0;
  let deductedLeaveDays = 0;
  const dayBreakdown: LeaveDayDetail[] = [];

  // Safety cap at 366 days to prevent accidental multi-year hangs
  while (cursor.getTime() <= end.getTime() && totalCalendarDays < 366) {
    const iso = toIsoDateUtc(cursor);
    const dayOfWeek = cursor.getUTCDay(); // 0 = Sun, 6 = Sat
    const isSunday = dayOfWeek === 0;
    const isSaturday = dayOfWeek === 6;
    const holiday = holidayMap.get(iso);

    totalCalendarDays += 1;

    if (isSunday) {
      excludedSundays += 1;
      excludedSundayDates.push(iso);
      if (holiday) {
        excludedHolidayItems.push({ date: iso, name: holiday.name, overlapsSunday: true });
      }
      dayBreakdown.push({
        date: iso,
        label: formatShortIsoDate(iso),
        dayShort: DAY_NAMES_SHORT[dayOfWeek],
        status: 'SUNDAY_EXCLUDED',
        holidayName: holiday?.name,
      });
    } else if (holiday) {
      excludedBankHolidays += 1;
      excludedHolidayItems.push({ date: iso, name: holiday.name, overlapsSunday: false });
      dayBreakdown.push({
        date: iso,
        label: formatShortIsoDate(iso),
        dayShort: DAY_NAMES_SHORT[dayOfWeek],
        status: 'BANK_HOLIDAY_EXCLUDED',
        holidayName: holiday.name,
      });
    } else {
      deductedLeaveDays += 1;
      if (isSaturday) {
        countedSaturdays += 1;
      }
      dayBreakdown.push({
        date: iso,
        label: formatShortIsoDate(iso),
        dayShort: DAY_NAMES_SHORT[dayOfWeek],
        status: isSaturday ? 'SATURDAY_WORKING' : 'WORKING',
      });
    }

    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  const sameDate = startDateStr === endDateStr;
  const startYear = start.getUTCFullYear();
  const endYear = end.getUTCFullYear();
  const formattedRange = sameDate
    ? formatShortIsoDate(startDateStr, true)
    : startYear === endYear
    ? `${formatShortIsoDate(startDateStr)} – ${formatShortIsoDate(endDateStr, true)}`
    : `${formatShortIsoDate(startDateStr, true)} – ${formatShortIsoDate(endDateStr, true)}`;

  const formattedDuration = `${formattedRange} (${deductedLeaveDays}d)`;

  return {
    isValid: true,
    startDate: startDateStr,
    endDate: endDateStr,
    totalCalendarDays,
    excludedSundays,
    excludedSundayDates,
    excludedBankHolidays,
    excludedHolidayItems,
    countedSaturdays,
    deductedLeaveDays,
    formattedDuration,
    dayBreakdown,
  };
};

export const getEffectiveLeaveDays = (
  leave: Pick<PrincipalStaffLeaveItem, 'startDate' | 'endDate' | 'leaveDays' | 'durationDates'>,
  bankHolidays: BankHolidayItem[] = DEFAULT_OFFICIAL_BANK_HOLIDAYS
): number => {
  if (leave.startDate && leave.endDate) {
    const calc = calculateLeaveDays(leave.startDate, leave.endDate, bankHolidays);
    if (calc.isValid) {
      return calc.deductedLeaveDays;
    }
  }
  if (typeof leave.leaveDays === 'number' && !Number.isNaN(leave.leaveDays)) {
    return leave.leaveDays;
  }
  if (/half-day/i.test(leave.durationDates)) {
    return 0.5;
  }
  const match = leave.durationDates.match(/\((\d+(?:\.\d+)?)d\)/i);
  if (match) {
    return Number(match[1]);
  }
  return 1;
};

export const getLeaveCalculationSummary = (
  leave: Pick<
    PrincipalStaffLeaveItem,
    | 'startDate'
    | 'endDate'
    | 'totalCalendarDays'
    | 'excludedSundays'
    | 'excludedBankHolidays'
    | 'excludedHolidayNames'
    | 'countedSaturdays'
    | 'leaveDays'
    | 'durationDates'
  >,
  bankHolidays: BankHolidayItem[] = DEFAULT_OFFICIAL_BANK_HOLIDAYS
) => {
  if (leave.startDate && leave.endDate) {
    const calc = calculateLeaveDays(leave.startDate, leave.endDate, bankHolidays);
    if (calc.isValid) {
      return {
        hasDateRange: true,
        startDate: leave.startDate,
        endDate: leave.endDate,
        totalCalendarDays: calc.totalCalendarDays,
        excludedSundays: calc.excludedSundays,
        excludedBankHolidays: calc.excludedBankHolidays,
        excludedHolidayNames: calc.excludedHolidayItems.map(
          (h) => `${h.name} (${formatShortIsoDate(h.date)})`
        ),
        countedSaturdays: calc.countedSaturdays,
        deductedLeaveDays: calc.deductedLeaveDays,
        dayBreakdown: calc.dayBreakdown,
      };
    }
  }

  const fallbackDays = getEffectiveLeaveDays(leave, bankHolidays);
  return {
    hasDateRange: false,
    startDate: leave.startDate,
    endDate: leave.endDate,
    totalCalendarDays: leave.totalCalendarDays ?? Math.ceil(fallbackDays),
    excludedSundays: leave.excludedSundays ?? 0,
    excludedBankHolidays: leave.excludedBankHolidays ?? 0,
    excludedHolidayNames: leave.excludedHolidayNames ?? [],
    countedSaturdays: leave.countedSaturdays ?? 0,
    deductedLeaveDays: fallbackDays,
    dayBreakdown: [] as LeaveDayDetail[],
  };
};
