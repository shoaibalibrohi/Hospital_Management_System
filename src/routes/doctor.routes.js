import { Router } from "express";
import {
    createDoctor,
    getAllDoctors,
    getDoctorById,
    updateDoctor,
    deleteDoctor,
    getDoctorsByDepartment,
    getDoctorsByHospital
} from "../controllers/doctor.controller.js";
import { upload } from "../middlewares/multer.js";
import { verifyJWT, verifyAdmin, verifyRoles } from "../middlewares/auth.middleware.js";

const router = Router();

// Public routes (require authentication but all roles can access)
router.route("/").get(verifyJWT, getAllDoctors); // All authenticated users can view doctors
router.route("/:id").get(verifyJWT, getDoctorById); // All authenticated users can view doctor details
router.route("/department/:departmentId").get(verifyJWT, getDoctorsByDepartment); // All can filter by department
router.route("/hospital/:hospitalId").get(verifyJWT, getDoctorsByHospital); // All can filter by hospital

// Admin only routes
router.route("/").post(verifyJWT, verifyAdmin, upload.single("avatar"), createDoctor); // Only admin can create doctors
router.route("/:id").put(verifyJWT, verifyRoles('admin', 'doctor'), updateDoctor); // Admin or doctor (own profile)
router.route("/:id").delete(verifyJWT, verifyAdmin, deleteDoctor); // Only admin can delete doctors

export default router