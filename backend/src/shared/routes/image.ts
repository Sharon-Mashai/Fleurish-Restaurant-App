import { Router } from "express";
import { authorizeAdmin } from "../../admin/middleware/authorizeAdmin";
import { uploadImage as uploadImageController, showImage } from "../controllers/image";
import { authenticate } from "../middleware/auth";
import { uploadImage as uploadImageMiddleware } from "../middleware/imageUpload";

const router = Router();

// Admin image upload
router.post(
  "/admin/images",
  authenticate,
  authorizeAdmin,
  uploadImageMiddleware,
  uploadImageController,
);

// Public image retrieval
router.get("/images/:id", showImage);

export default router;