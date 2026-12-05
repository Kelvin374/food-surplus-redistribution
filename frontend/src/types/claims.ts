export type ClaimStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'EXPIRED'
  | 'NO_SHOW';
  

export interface CreateClaimData {
  listingId: string;
  quantity: number;
  note?: string;
}

export interface ClaimListingSummary {
  id: string;
  title: string;
  unit: string;
  status: string;
  pickupStart: string;
  pickupEnd: string;
  address: string | null;
}

export interface Claim {
  id: string;
  listingId: string;
  receiverId: string;
  quantity: number;
  status: ClaimStatus;
  pickupCodeLast4: string;
  pickupCode?: string;
  pickupQrDataUrl?: string;
  note: string | null;
  expiresAt: string;
  confirmedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  createdAt: string;
  updatedAt: string;
  listing: ClaimListingSummary;
}

export interface ClaimPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface PaginatedClaims {
  items: Claim[];
  meta: ClaimPagination;
}

export interface ClaimSearchParams {
  page?: number;
  limit?: number;
  status?: ClaimStatus;
}

export interface CancelClaimData {
  reason?: string;
}
