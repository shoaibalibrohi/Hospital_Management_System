import { Router } from "express";
import {
    createAppointment,
    getAllAppointments,
    getAppointmentById,
    updateAppointment,
    deleteAppointment,
    getAppointmentsByPatient,
    getAppointmentsByDoctor,
    getAppointmentsByStatus,
    updateAppointmentStatus,
    getAppointmentsByDateRange,
    cancelAppointment
} from "../controllers/appointment_system.controller.js";
import { verifyJWT, verifyAdmin, verifyRoles } from "../middlewares/auth.middleware.js";

const router = Router();

// All authenticated users can view appointments (filtered in controller)
router.route("/").get(verifyJWT, getAllAppointments);

// Patients can create appointments, Admin can also create
router.route("/").post(verifyJWT, verifyRoles('admin', 'patient'), createAppointment);

// All authenticated users can view appointment details (filtered in controller)
router.route("/:id").get(verifyJWT, getAppointmentById);

// Admin and Patient (own appointments) can update
router.route("/:id").put(verifyJWT, verifyRoles('admin', 'patient', 'doctor'), updateAppointment);

// Admin and Patient (own appointments) can delete
router.route("/:id").delete(verifyJWT, verifyRoles('admin', 'patient'), deleteAppointment);

// Filter routes - all authenticated users (filtered in controller)
router.route("/patient/:patientId").get(verifyJWT, getAppointmentsByPatient);
router.route("/doctor/:doctorId").get(verifyJWT, getAppointmentsByDoctor);
router.route("/status/:status").get(verifyJWT, getAppointmentsByStatus);
router.route("/date-range/search").get(verifyJWT, getAppointmentsByDateRange);

// Status update - Admin and Doctor can update status
router.route("/:id/status").patch(verifyJWT, verifyRoles('admin', 'doctor'), updateAppointmentStatus);

// Cancel appointment - Admin and Patient (own appointments) can cancel
router.route("/:id/cancel").patch(verifyJWT, verifyRoles('admin', 'patient'), cancelAppointment);

export default router;

