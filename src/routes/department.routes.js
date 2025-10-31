import { Router } from "express";
import {
    createDepartment,
    getAllDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment,
    addDoctorToDepartment,
    removeDoctorFromDepartment,
    getDepartmentsByHospital,
    getDoctorsInDepartment,
    setHeadOfDepartment,
    getDepartmentStatistics,
    toggleDepartmentStatus,
} from "../controllers/department.controller.js";
import { verifyJWT, verifyAdmin, verifyRoles } from "../middlewares/auth.middleware.js";

const router = Router();

// All authenticated users can view departments
router.route("/").get(verifyJWT, getAllDepartments);
router.route("/:id").get(verifyJWT, getDepartmentById);
router.route("/hospital/:hospitalId").get(verifyJWT, getDepartmentsByHospital);
router.route("/:id/doctors").get(verifyJWT, getDoctorsInDepartment);

// Admin only routes - Create, Update, Delete
router.route("/").post(verifyJWT, verifyAdmin, createDepartment);
router.route("/:id").put(verifyJWT, verifyAdmin, updateDepartment);
router.route("/:id").delete(verifyJWT, verifyAdmin, deleteDepartment);

// Admin only - Doctor management
router.route("/:id/doctor").post(verifyJWT, verifyAdmin, addDoctorToDepartment);
router.route("/:id/doctor/remove").post(verifyJWT, verifyAdmin, removeDoctorFromDepartment);
router.route("/:id/head").patch(verifyJWT, verifyAdmin, setHeadOfDepartment);

// Admin and Doctor can view statistics
router.route("/:id/statistics").get(verifyJWT, verifyRoles('admin', 'doctor'), getDepartmentStatistics);

// Admin only - Toggle status
router.route("/:id/toggle-status").patch(verifyJWT, verifyAdmin, toggleDepartmentStatus);

export default router;

