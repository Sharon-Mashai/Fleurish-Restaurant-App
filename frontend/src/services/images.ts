import api from "./api";

export interface ImageUploadInput {
  uri: string;
  fileName: string | null;
  mimeType: string | null;
}

export interface UploadedImage {
  id: number;
  mimeType: string;
  originalFilename: string;
  fileSize: number;
  imageUrl: string;
}

export interface ImageUploadResponse {
  status: "success";
  message: string;
  data: {
    image: UploadedImage;
  };
}

export const uploadImage = async (
  input: ImageUploadInput,
): Promise<ImageUploadResponse> => {
  const formData = new FormData();

  formData.append(
    "image",
    {
      uri: input.uri,
      name: input.fileName ?? "image.jpg",
      type: input.mimeType ?? "image/jpeg",
    } as unknown as Blob,
  );

  const response = await api.post<ImageUploadResponse>(
    "/admin/images",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    },
  );

  return response.data;
};