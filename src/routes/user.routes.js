import { Router } from "express";
import { upload } from "../middlewares/multer.js";
import {
  registerUser,
  loginUser,
  logoutUser,
  getCurrentUser,
  changePassword,
  updateAccountDetails,
  updateUserAvatar,
  updateUserById,
  getAllUsers,
  getUserById,
  deleteUser,
} from "../controllers/user.controller.js";
import { verifyJWT, verifyAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

//public routes (no authentication required)
router.route("/register").post(upload.single("avatar"), registerUser);
router.route("/login").post(loginUser);

//Protected routes (authentication required)
router.route("/logout").post(verifyJWT, logoutUser);
router.route("/current-user").get(verifyJWT, getCurrentUser);
router.route("/change-password").post(verifyJWT, changePassword);
router.route("/update-account").put(verifyJWT, updateAccountDetails);
router
  .route("/update-avatar")
  .put(upload.single("avatar"), verifyJWT, updateUserAvatar);

// Admin only routes
router.route("/admin/users").get(verifyJWT, verifyAdmin, getAllUsers);
router
  .route("/:id")
  .get(verifyJWT, verifyAdmin, getUserById)
  .patch(verifyJWT, verifyAdmin, updateUserById)
  .delete(verifyJWT, verifyAdmin, deleteUser);

export default router;