import { Router } from "express";
import {
    createBill,
    getAllBills,
    getBillById,
    updateBill,
    deleteBill,
    addPayment,
    getPaymentHistory,
    getBillsByPatient,
    getBillsByHospital,
    getBillingStatistics,
    getOverdueBills,
    generateInvoice,
    updateInsuranceClaim
} from "../controllers/billing.controller.js";
import { verifyJWT, verifyAdmin, verifyRoles } from "../middlewares/auth.middleware.js";

const router = Router();

// Admin can view all bills, Patient can view own bills (filtered in controller)
router.route("/").get(verifyJWT, verifyRoles('admin', 'patient'), getAllBills);

// Admin only - Create, Update, Delete bills
router.route("/").post(verifyJWT, verifyAdmin, createBill);
router.route("/:id").put(verifyJWT, verifyAdmin, updateBill);
router.route("/:id").delete(verifyJWT, verifyAdmin, deleteBill);

// Admin and Patient (own bills) can view bill details
router.route("/:id").get(verifyJWT, verifyRoles('admin', 'patient'), getBillById);

// Admin only - Payment management
router.route("/:id/payment").post(verifyJWT, verifyAdmin, addPayment);

// Admin and Patient (own bills) can view payment history
router.route("/:id/payment-history").get(verifyJWT, verifyRoles('admin', 'patient'), getPaymentHistory);

// Query routes - Admin and Patient (filtered in controller)
router.route("/patient/:patientId").get(verifyJWT, verifyRoles('admin', 'patient'), getBillsByPatient);
router.route("/hospital/:hospitalId").get(verifyJWT, verifyAdmin, getBillsByHospital);

// Admin only - Statistics and overdue bills
router.route("/statistics/overview").get(verifyJWT, verifyAdmin, getBillingStatistics);
router.route("/overdue/list").get(verifyJWT, verifyAdmin, getOverdueBills);

// Invoice and insurance - Admin and Patient (own bills)
router.route("/:id/invoice").get(verifyJWT, verifyRoles('admin', 'patient'), generateInvoice);
router.route("/:id/insurance-claim").patch(verifyJWT, verifyAdmin, updateInsuranceClaim);

export default router;

