import { Router } from "express";
import { createPatient,
        getAllPatients,
        getPatientById,
        updatePatient,
        deletePatient
 } from "../controllers/patient.controller.js";
import { verifyJWT, verifyAdmin, verifyRoles } from "../middlewares/auth.middleware.js";

const router = Router();

// Admin and Doctor can view all patients (doctors will see filtered results in controller)
router.route("/").get(verifyJWT, verifyRoles('admin', 'doctor'), getAllPatients);

// Admin only can create patients
router.route("/").post(verifyJWT, verifyAdmin, createPatient);

// All authenticated users can view patient details (filtered in controller)
router.route("/:id").get(verifyJWT, getPatientById);

// Admin and Patient (own profile) can update
router.route("/:id").put(verifyJWT, verifyRoles('admin', 'patient'), updatePatient);

// Only admin can delete patients
router.route("/:id").delete(verifyJWT, verifyAdmin, deletePatient);

export default router;