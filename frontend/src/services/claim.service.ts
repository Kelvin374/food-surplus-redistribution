
import api from './api';
import type { ApiResponse } from '../types/auth';
import type {
  Claim,
  CreateClaimData,
  PaginatedClaims,
  ClaimSearchParams,
  CancelClaimData,
} from '../types/claims';

const createClaim = async (data: CreateClaimData): Promise<Claim> => {
  const response = await api.post<ApiResponse<Claim>>('/claims', data);
  return response.data.data;
};

const getMyClaims = async (
  params: ClaimSearchParams = {},
): Promise<PaginatedClaims> => {
  const response = await api.get<ApiResponse<PaginatedClaims>>('/claims', {
    params,
  });
  return response.data.data;
};

const getClaim = async (id: string): Promise<Claim> => {
  const response = await api.get<ApiResponse<Claim>>(`/claims/${id}`);
  return response.data.data;
};

const cancelClaim = async (
  id: string,
  data: CancelClaimData = {},
): Promise<Claim> => {
  const response = await api.post<ApiResponse<Claim>>(
    `/claims/${id}/cancel`,
    data,
  );
  return response.data.data;
};

const rotatePickupCode = async (id: string): Promise<Claim> => {
  const response = await api.post<ApiResponse<Claim>>(
    `/claims/${id}/rotate`,
  );
  return response.data.data;
};

export const claimService = {
  createClaim,
  getMyClaims,
  getClaim,
  cancelClaim,
  rotatePickupCode,
};
