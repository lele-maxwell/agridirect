// The five reasons a buyer can give, as the API knows them.
export const REPORT_REASONS = ['unavailable', 'wrong_details', 'advance_payment', 'fake', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
