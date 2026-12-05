
import api from './api';

import type { ApiResponse } from '../types/auth';

import type {
  Listing,
  ListingStatus,
  PaginatedListings,
  CreateListingData,
  UpdateListingData,
  ListingSearchParams,
} from '../types/listing';

interface UploadFileResponse {
  url: string;
  provider: 'cloudinary' | 'local';
  mimeType: string;
  size: number;
  publicId?: string;
}

export const listingService = {
  async searchListings(
    params: ListingSearchParams,
  ): Promise<PaginatedListings> {
    const response = await api.get<ApiResponse<PaginatedListings>>(
      '/listings',
      {
        params: {
          ...params,
          dietary: params.dietary?.join(','),
        },
      },
    );

    return response.data.data;
  },

  async getMyListings(
    page = 1,
    limit = 20,
    status?: ListingStatus,
  ): Promise<PaginatedListings> {
    const response = await api.get<ApiResponse<PaginatedListings>>(
      '/listings/mine',
      {
        params: {
          page,
          limit,
          ...(status ? { status } : {}),
        },
      },
    );

    return response.data.data;
  },

  async getListing(id: string): Promise<Listing> {
    const response = await api.get<ApiResponse<Listing>>(
      `/listings/${id}`,
    );

    return response.data.data;
  },

  async createListing(data: CreateListingData): Promise<Listing> {
    const response = await api.post<ApiResponse<Listing>>(
      '/listings',
      data,
    );

    return response.data.data;
  },

  async updateListing(
    id: string,
    data: UpdateListingData,
  ): Promise<Listing> {
    const response = await api.patch<ApiResponse<Listing>>(
      `/listings/${id}`,
      data,
    );

    return response.data.data;
  },

  async cancelListing(
    id: string,
    reason?: string,
  ): Promise<void> {
    await api.delete(`/listings/${id}`, {
      data: reason ? { reason } : {},
    });
  },

  async uploadListingImage(file: File): Promise<string> {
    const formData = new FormData();

    formData.append('file', file);

    const response = await api.post<ApiResponse<UploadFileResponse>>(
      '/files/upload?folder=listings',
      formData,
    );

    return response.data.data.url;
  },
};
