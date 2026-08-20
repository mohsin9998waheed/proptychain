export type Property = {
  id: bigint;
  name: string;
  symbol: string;
  location: string;
  description: string;
  imageURI: string;
  totalShares: bigint;
  soldShares: bigint;
  pricePerShare: bigint;
  token: string;
  active: boolean;
  listedAt: bigint;
};

export type Sale = {
  id: bigint;
  propertyId: bigint;
  buyer: string;
  shares: bigint;
  amountPaid: bigint;
  timestamp: bigint;
};

export type KycRecord = {
  status: number;
  fullName: string;
  country: string;
  documentHash: string;
  submittedAt: bigint;
  reviewedAt: bigint;
  reviewer: string;
  rejectionReason: string;
};

export const KYC_LABELS = ["Not submitted", "Pending review", "Approved", "Rejected"] as const;
