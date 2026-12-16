
import api from "./api";

export interface DiscoveryRestaurant {
  id: number;
  name: string;
  description: string | null;
  logoUrl: string | null;
  coverImageUrl: string | null;
  deliveryFee: string | number;
  minimumOrderAmount: string | number;
  openingHours: Record<string, unknown> | null;
  city: string | null;
  province: string | null;
  country: string | null;
}

export interface DiscoveryCategory {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
}

export interface FeaturedItem {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  price: string | number;
  isFeatured: boolean;
  categoryName: string;
  imageUrl: string | null;
}

export interface CustomerDiscovery {
  restaurant: DiscoveryRestaurant | null;
  categories: DiscoveryCategory[];
  featuredItems: FeaturedItem[];
}

export interface DiscoveryResponse {
  status: "success";
  message: string;
  data: CustomerDiscovery;
}

export const getCustomerDiscovery = async (): Promise<DiscoveryResponse> => {
  const response = await api.get<DiscoveryResponse>(
    "/customer/discovery",
  );

  return response.data;
};
