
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

  const fileName = input.fileName ?? "image.jpg";
  const mimeType = input.mimeType ?? "image/jpeg";

  if (process.env.EXPO_OS === "web") {
    const imageResponse = await fetch(input.uri);
    const imageBlob = await imageResponse.blob();

    const imageFile = new File(
      [imageBlob],
      fileName,
      { type: mimeType },
    );

    formData.append("image", imageFile);
  } else {
    formData.append(
      "image",
      {
        uri: input.uri,
        name: fileName,
        type: mimeType,
      } as unknown as Blob,
    );
  }

  const response = await api.post<ImageUploadResponse>(
    "/admin/images",
    formData,
    {
      headers: {
        "Content-Type": undefined,
      },
    },
  );

  return response.data;
};
