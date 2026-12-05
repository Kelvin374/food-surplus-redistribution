
import api from './api';
import type { ApiResponse, User } from '../types/auth';

export interface UpdateProfileData {
  name?: string;
  phone?: string | null;
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
  emailNotifs?: boolean;
  inAppNotifs?: boolean;
}

export const userService = {
  async updateProfile(data: UpdateProfileData): Promise<User> {
    const response = await api.patch<ApiResponse<User>>(
      '/users/me',
      data,
    );

    return response.data.data;
  },
};
