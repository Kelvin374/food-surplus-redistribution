
export type OrganizationType =
  | 'NGO'
  | 'NON_PROFIT'
  | 'COMMUNITY_BASED'
  | 'SCHOOL'
  | 'HOSPITAL'
  | 'FOOD_BANK'
  | 'BUSINESS'
  | 'OTHER';

export type OrganizationStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REJECTED'
  | 'SUSPENDED';

export interface Organization {
  id: string;
  ownerId: string;
  name: string;
  type: OrganizationType;
  registrationNumber: string | null;
  description: string | null;
  address: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  website: string | null;
  documentUrl: string;
  status: OrganizationStatus;
  reviewNote: string | null;
  reviewedAt: string | null;
  reviewedById: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrganizationData {
  name: string;
  type: OrganizationType;
  registrationNumber?: string;
  description?: string;
  address?: string;
  contactEmail?: string;
  contactPhone?: string;
  website?: string;
  documentUrl: string;
}

export type UpdateOrganizationData =
  Partial<CreateOrganizationData>;
