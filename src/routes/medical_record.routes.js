import { Router } from "express";
import {
  createMedicalRecord,
  getAllMedicalRecords,
  getMedicalRecordById,
  updateMedicalRecord,
  deleteMedicalRecord,
} from "../controllers/medical_record.controller.js";
import { verifyJWT, verifyAdmin, verifyRoles } from "../middlewares/auth.middleware.js";

const router = Router();

// Admin and Doctor can view all medical records (doctors see filtered results)
router.route("/").get(verifyJWT, verifyRoles('admin', 'doctor'), getAllMedicalRecords);

// Admin and Doctor can create medical records
router.route("/").post(verifyJWT, verifyRoles('admin', 'doctor'), createMedicalRecord);

// All authenticated users can view medical record details (filtered in controller)
router.route("/:id").get(verifyJWT, getMedicalRecordById);

// Admin and Doctor can update medical records
router.route("/:id").patch(verifyJWT, verifyRoles('admin', 'doctor'), updateMedicalRecord);

// Admin only can delete medical records
router.route("/:id").delete(verifyJWT, verifyAdmin, deleteMedicalRecord);

export default router;
