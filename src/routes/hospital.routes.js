import { Router } from "express";
import { createHospital,
        getAllHospitals,
        HospitalDetailsById,
        addDoctorToHospital,
        deleteHospital } from "../controllers/hospital.controller.js";
import { upload } from "../middlewares/multer.js";
import { verifyJWT, verifyAdmin } from "../middlewares/auth.middleware.js";

const router = Router();

// All authenticated users can view hospitals
router.route("/").get(verifyJWT, getAllHospitals);
router.route("/:id").get(verifyJWT, HospitalDetailsById);

// Admin only routes - Create, Update, Delete
router.route("/").post(verifyJWT, verifyAdmin, upload.single("avatar"), createHospital);
router.route("/:id").post(verifyJWT, verifyAdmin, addDoctorToHospital);
router.route("/:id").delete(verifyJWT, verifyAdmin, deleteHospital);

export default router