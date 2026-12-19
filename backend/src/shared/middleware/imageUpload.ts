
import { NextFunction, Request, Response } from "express";
import multer from "multer";

type UploadError = Error & {
  statusCode?: number;
};

const storage = multer.memoryStorage();

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.mimetype)) {
      const error: UploadError = Object.assign(
        new Error("Only JPEG, PNG and WebP images are allowed."),
        { statusCode: 400 },
      );

      callback(error);
      return;
    }

    callback(null, true);
  },
});

export const uploadImage = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  upload.single("image")(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      const statusCode =
        error.code === "LIMIT_FILE_SIZE" ? 413 : 400;

      next(
        Object.assign(
          new Error(
            error.code === "LIMIT_FILE_SIZE"
              ? "Image must not exceed 5 MB."
              : "Invalid image upload.",
          ),
          { statusCode },
        ),
      );

      return;
    }

    next(error);
  });
};
