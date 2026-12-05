export const TRIAL_PASS_WHATSAPP_MESSAGE =
  "Hello KRONOS FITNESS! I am interested in getting a 1-day trial pass. Please let me know if I can visit the gym.";

export function getGymWhatsAppNumber(): string | null {
  const raw = process.env.NEXT_PUBLIC_GYM_WHATSAPP_NUMBER ?? "";
  const digitsOnly = raw.replace(/\D/g, "");
  // International E.164 numbers contain between 10 and 15 digits
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return null;
  }
  return digitsOnly;
}

export function isWhatsAppConfigured(): boolean {
  return getGymWhatsAppNumber() !== null;
}

export function buildWhatsAppUrl(message: string): string | null {
  const phone = getGymWhatsAppNumber();
  if (!phone) {
    return null;
  }
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function buildPlanWhatsAppMessage(planTitle: string, duration: string): string {
  return `Hello KRONOS FITNESS! I am interested in the ${planTitle} (${duration}) membership plan. Please share details and joining instructions.`;
}

export function buildProgramWhatsAppMessage(programName: string): string {
  return `Hello KRONOS FITNESS! I am interested in a 1-day trial pass for ${programName}. Please let me know if I can visit the gym.`;
}
