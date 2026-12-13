// Small date helpers kept out of render functions.
export const daysAgoIso = (days: number): string => new Date(Date.now() - days * 86400000).toISOString();
export const msFromNow = (days: number): number => Date.now() + days * 86400000;
