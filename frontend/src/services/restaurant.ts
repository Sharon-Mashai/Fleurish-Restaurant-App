
import api from "./api";

export interface RestaurantDetails {
  id: number;
  name: string;
  description: string | null;
  contactEmail: string | null;
  contactNumber: string | null;
  streetAddress: string | null;
  suburb: string | null;
  city: string | null;
  province: string | null;
  postalCode: string | null;
  country: string;
  latitude: number | null;
  longitude: number | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  logoImageId: number | null;
  coverImageId: number | null;
  openingHours: Record<string, unknown>;
  deliveryFee: string;
  minimumOrderAmount: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RestaurantDetailsInput {
  name: string;
  description?: string | null;
  contactEmail?: string | null;
  contactNumber?: string | null;
  streetAddress?: string | null;
  suburb?: string | null;
  city?: string | null;
  province?: string | null;
  postalCode?: string | null;
  country?: string;
  latitude?: number | null;
  longitude?: number | null;
  logoUrl?: string | null;
  coverImageUrl?: string | null;
  logoImageId?: number | null;
  coverImageId?: number | null;
  openingHours?: Record<string, unknown>;
  deliveryFee?: string;
  minimumOrderAmount?: string;
  isActive?: boolean;
}

export interface RestaurantResponse {
  status: "success";
  data: {
    restaurant: RestaurantDetails;
  };
}

export const getRestaurantDetails = async (): Promise<RestaurantResponse> => {
  const response = await api.get<RestaurantResponse>("/admin/restaurant");
  return response.data;
};

export const createRestaurantDetails = async (
  data: RestaurantDetailsInput,
): Promise<RestaurantResponse> => {
  const response = await api.post<RestaurantResponse>(
    "/admin/restaurant",
    data,
  );
  return response.data;
};

export const updateRestaurantDetails = async (
  data: Partial<RestaurantDetailsInput>,
): Promise<RestaurantResponse> => {
  const response = await api.patch<RestaurantResponse>(
    "/admin/restaurant",
    data,
  );
  return response.data;
};
