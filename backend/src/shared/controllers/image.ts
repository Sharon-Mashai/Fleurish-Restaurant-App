
import { NextFunction, Request, Response } from "express";
import {
  getImageById,
  saveImage,
} from "../services/image";

export const uploadImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    if (!req.file) {
      res.status(400).json({
        status: "error",
        message: "Please select an image to upload.",
      });
      return;
    }

    const image = await saveImage({
      buffer: req.file.buffer,
      mimeType: req.file.mimetype,
      originalFilename: req.file.originalname,
      fileSize: req.file.size,
    });

    res.status(201).json({
      status: "success",
      message: "Image uploaded successfully.",
      data: {
        image: {
          ...image,
          imageUrl: `/api/images/${image.id}`,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const showImage = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const imageId = Number(req.params.id);

    if (!Number.isSafeInteger(imageId) || imageId <= 0) {
      res.status(400).json({
        status: "error",
        message: "Invalid image ID.",
      });
      return;
    }

    const image = await getImageById(imageId);

    if (!image) {
      res.status(404).json({
        status: "error",
        message: "Image not found.",
      });
      return;
    }

    res.setHeader("Content-Type", image.mimeType);
    res.setHeader("Content-Length", image.imageData.length);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-Content-Type-Options", "nosniff");

    res.status(200).send(image.imageData);
  } catch (error) {
    next(error);
  }
};
