
import api from './api';
import type { ApiResponse } from '../types/auth';

export type OrganizationType =
  | 'RESTAURANT'
  | 'BAKERY'
  | 'SUPERMARKET'
  | 'CATERER'
  | 'GROCERY'
  | 'FOOD_BANK'
  | 'SHELTER'
  | 'COMMUNITY_FRIDGE'
  | 'INDIVIDUAL'
  | 'OTHER';

export type OrganizationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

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

export interface OrganizationData {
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

interface UploadResponse {
  url: string;
  provider: string;
  mimeType: string;
  size: number;
  publicId?: string;
}

export const organizationService = {
  async getMine(): Promise<Organization> {
    const response = await api.get<ApiResponse<Organization>>(
      '/organizations/me',
    );
    return response.data.data;
  },

  async create(data: OrganizationData): Promise<Organization> {
    const response = await api.post<ApiResponse<Organization>>(
      '/organizations',
      data,
    );
    return response.data.data;
  },

  async update(data: OrganizationData): Promise<Organization> {
    const response = await api.patch<ApiResponse<Organization>>(
      '/organizations/me',
      data,
    );
    return response.data.data;
  },

  async uploadProof(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post<ApiResponse<UploadResponse>>(
      '/files/upload?folder=proof',
      formData,
    );

    return response.data.data.url;
  },
};
