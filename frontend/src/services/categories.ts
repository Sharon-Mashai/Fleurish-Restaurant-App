import api from "./api";

export interface Category {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  imageId: number | null;
  displayOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryInput {
  name: string;
  description?: string | null;
  imageUrl?: string | null;
  imageId?: number | null;
  displayOrder?: number;
  isActive?: boolean;
}

export interface CategoriesResponse {
  status: "success";
  data: {
    categories: Category[];
  };
}

export interface CategoryResponse {
  status: "success";
  data: {
    category: Category;
  };
}

export interface DeleteCategoryResponse {
  status: "success";
  message: string;
}

export const getCategories = async (): Promise<CategoriesResponse> => {
  const response = await api.get<CategoriesResponse>("/admin/categories");
  return response.data;
};

export const getCategoryById = async (
  id: number,
): Promise<CategoryResponse> => {
  const response = await api.get<CategoryResponse>(
    `/admin/categories/${id}`,
  );
  return response.data;
};

export const createCategory = async (
  data: CategoryInput,
): Promise<CategoryResponse> => {
  const response = await api.post<CategoryResponse>(
    "/admin/categories",
    data,
  );
  return response.data;
};

export const updateCategory = async (
  id: number,
  data: Partial<CategoryInput>,
): Promise<CategoryResponse> => {
  const response = await api.patch<CategoryResponse>(
    `/admin/categories/${id}`,
    data,
  );
  return response.data;
};

export const deleteCategory = async (
  id: number,
): Promise<DeleteCategoryResponse> => {
  const response = await api.delete<DeleteCategoryResponse>(
    `/admin/categories/${id}`,
  );
  return response.data;
};