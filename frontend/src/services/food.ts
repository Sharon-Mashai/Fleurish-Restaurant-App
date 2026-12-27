import api from "./api";

export interface FoodItem {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  price: string | number;
  isFeatured: boolean;
  categoryName: string;
  imageUrl: string | null;
}

export interface FoodCustomization {
  id: number;
  name: string;
  selectionType: "single" | "multiple";
  isRequired: boolean;
  minSelections: number;
  maxSelections: number;
  options: unknown[];
  displayOrder: number;
}

export interface FoodExtra {
  id: string;
  name: string;
  price: string;
}

export interface FoodDetailsResponse {
  status: "success";
  message: string;
  data: {
    item: FoodItem;
    customizations: FoodCustomization[];
    extras: FoodExtra[];
  };
}

export const getFoodDetails = async (
  foodId: number,
): Promise<FoodDetailsResponse> => {
  const response = await api.get<FoodDetailsResponse>(
    `/customer/menu/items/${foodId}`,
  );

  return response.data;
};
