
import api from "./api";

export interface MenuItem {
  id: number;
  categoryId: number;
  name: string;
  description: string | null;
  price: string;
  isAvailable: boolean;
  isFeatured: boolean;
  displayOrder: number;
  imageId: number | null;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MenuItemInput {
  categoryId: number;
  name: string;
  description?: string | null;
  price: string;
  isAvailable?: boolean;
  isFeatured?: boolean;
  displayOrder?: number;
  imageId?: number | null;
}

export interface MenuItemsResponse {
  status: "success";
  data: {
    menuItems: MenuItem[];
  };
}

export interface MenuItemResponse {
  status: "success";
  message?: string;
  data: {
    menuItem: MenuItem;
  };
}

export interface DeleteMenuItemResponse {
  status: "success";
  message: string;
}

export const getMenuItems = async (): Promise<MenuItemsResponse> => {
  const response = await api.get<MenuItemsResponse>("/admin/menu-items");
  return response.data;
};

export const getMenuItemById = async (
  id: number,
): Promise<MenuItemResponse> => {
  const response = await api.get<MenuItemResponse>(
    `/admin/menu-items/${id}`,
  );
  return response.data;
};

export const createMenuItem = async (
  data: MenuItemInput,
): Promise<MenuItemResponse> => {
  const response = await api.post<MenuItemResponse>(
    "/admin/menu-items",
    data,
  );
  return response.data;
};

export const updateMenuItem = async (
  id: number,
  data: Partial<MenuItemInput>,
): Promise<MenuItemResponse> => {
  const response = await api.patch<MenuItemResponse>(
    `/admin/menu-items/${id}`,
    data,
  );
  return response.data;
};

export const deleteMenuItem = async (
  id: number,
): Promise<DeleteMenuItemResponse> => {
  const response = await api.delete<DeleteMenuItemResponse>(
    `/admin/menu-items/${id}`,
  );
  return response.data;
};
