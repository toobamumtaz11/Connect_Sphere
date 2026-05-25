export const normalizePhoneNumber = (phone: string): string | null => {
  if (!phone) return null;

  const trimmed = phone.trim();
  const plusNormalized = trimmed.replace(/\s+/g, '');

  // Keep explicit + format
  if (plusNormalized.startsWith('+')) {
    const digits = plusNormalized.replace(/[^\d+]/g, '');
    return digits;
  }

  // Convert 00 prefix to +
  if (plusNormalized.startsWith('00')) {
    const digits = plusNormalized.slice(2).replace(/\D/g, '');
    return digits ? `+${digits}` : null;
  }

  const digits = plusNormalized.replace(/\D/g, '');
  if (!digits) return null;

  // Handle local Pakistan numbers
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+92${digits.slice(1)}`;
  }

  if (digits.length === 10) {
    return `+92${digits}`;
  }

  // If already includes country code without +
  if (digits.length >= 11) {
    return `+${digits}`;
  }

  return null;
};
