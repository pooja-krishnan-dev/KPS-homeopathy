// ─── Clinic Hours Utility ────────────────────────────────────────────────────
// All times are in IST (UTC+5:30). Sunday is a holiday.

export interface ClinicStatus {
  isOpen: boolean;
  message: string;
  messageML: string;
}

/**
 * Returns the current clinic open/closed status based on IST.
 * Hours: 9:30 AM – 1:30 PM and 3:30 PM – 7:30 PM, Sunday holiday.
 */
export function getClinicStatus(): ClinicStatus {
  // Get current time in IST
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const ist = new Date(utc + 5.5 * 3600000);

  const day = ist.getDay(); // 0 = Sunday
  const hours = ist.getHours();
  const minutes = ist.getMinutes();
  const timeInMinutes = hours * 60 + minutes;

  // Sunday
  if (day === 0) {
    return {
      isOpen: false,
      message: 'Closed · Sunday Holiday',
      messageML: 'അടച്ചിരിക്കുന്നു · ഞായറാഴ്ച അവധി',
    };
  }

  // Morning session: 9:30 (570) – 13:30 (810)
  const morningStart = 9 * 60 + 30;  // 570
  const morningEnd = 13 * 60 + 30;   // 810

  // Afternoon session: 15:30 (930) – 19:30 (1170)
  const afternoonStart = 15 * 60 + 30; // 930
  const afternoonEnd = 19 * 60 + 30;   // 1170

  if (timeInMinutes >= morningStart && timeInMinutes < morningEnd) {
    return {
      isOpen: true,
      message: 'Open Now · Until 1:30 PM',
      messageML: 'ഇപ്പോൾ തുറന്നിരിക്കുന്നു · 1:30 PM വരെ',
    };
  }

  if (timeInMinutes >= afternoonStart && timeInMinutes < afternoonEnd) {
    return {
      isOpen: true,
      message: 'Open Now · Until 7:30 PM',
      messageML: 'ഇപ്പോൾ തുറന്നിരിക്കുന്നു · 7:30 PM വരെ',
    };
  }

  // Between sessions
  if (timeInMinutes >= morningEnd && timeInMinutes < afternoonStart) {
    return {
      isOpen: false,
      message: 'Closed · Opens at 3:30 PM',
      messageML: 'അടച്ചിരിക്കുന്നു · 3:30 PM-ന് തുറക്കും',
    };
  }

  // Before morning
  if (timeInMinutes < morningStart) {
    return {
      isOpen: false,
      message: 'Closed · Opens at 9:30 AM',
      messageML: 'അടച്ചിരിക്കുന്നു · 9:30 AM-ന് തുറക്കും',
    };
  }

  // After evening
  return {
    isOpen: false,
    message: 'Closed · Opens tomorrow at 9:30 AM',
    messageML: 'അടച്ചിരിക്കുന്നു · നാളെ 9:30 AM-ന് തുറക്കും',
  };
}
