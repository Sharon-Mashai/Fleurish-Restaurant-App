
import api from "./api";

export interface MenuCategory {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  displayOrder: number;
}

export interface CategoryMenuItem {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  price: string | number;
  isFeatured: boolean;
  imageUrl: string | null;
}

export interface CategoryMenuResponse {
  status: "success";
  message: string;
  data: {
    category: MenuCategory;
    menuItems: CategoryMenuItem[];
  };
}

export const getCategoryMenu = async (
  categoryId: number,
): Promise<CategoryMenuResponse> => {
  const response = await api.get<CategoryMenuResponse>(
    `/customer/menu/categories/${categoryId}`,
  );

  return response.data;
};
