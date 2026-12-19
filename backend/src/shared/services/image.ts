
import { pool } from "../../config/database";

export interface SaveImageInput {
  buffer: Buffer;
  mimeType: string;
  originalFilename: string;
  fileSize: number;
}

export interface StoredImage {
  id: number;
  mimeType: string;
  originalFilename: string;
  fileSize: number;
}

export interface ImageData {
  imageData: Buffer;
  mimeType: string;
}

export const saveImage = async (
  input: SaveImageInput,
): Promise<StoredImage> => {
  const result = await pool.query(
    `INSERT INTO images (
       image_data,
       mime_type,
       original_filename,
       file_size
     )
     VALUES ($1, $2, $3, $4)
     RETURNING
       id,
       mime_type AS "mimeType",
       original_filename AS "originalFilename",
       file_size AS "fileSize"`,
    [
      input.buffer,
      input.mimeType,
      input.originalFilename,
      input.fileSize,
    ],
  );

  return result.rows[0] as StoredImage;
};

export const getImageById = async (
  id: number,
): Promise<ImageData | null> => {
  const result = await pool.query(
    `SELECT
       image_data AS "imageData",
       mime_type AS "mimeType"
     FROM images
     WHERE id = $1`,
    [id],
  );

  return (result.rows[0] as ImageData | undefined) ?? null;
};
