import { Billing } from "../models/billing.models.js";
import { Patient } from "../models/patient.models.js";
import { Doctor } from "../models/doctor.models.js";
import { Hospital } from "../models/hospital.models.js";
import { Department } from "../models/department.models.js";
import { appointmentSystem } from "../models/appointment_system.models.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyanHandler.js";

// 1. Create a new bill
const createBill = asyncHandler(async (req, res) => {
    const {
        patient,
        hospital,
        doctor,
        appointment,
        department,
        services,
        taxPercentage,
        discountPercentage,
        discount,
        dueDate,
        insuranceDetails,
        notes,
        createdBy
    } = req.body;

    // Validate required fields
    if (!patient || !hospital) {
        throw new ApiError(400, "Patient and Hospital are required");
    }

    if (!services || services.length === 0) {
        throw new ApiError(400, "At least one service is required");
    }

    // Verify patient exists
    const patientExists = await Patient.findById(patient);
    if (!patientExists) {
        throw new ApiError(404, "Patient not found");
    }

    // Verify hospital exists
    const hospitalExists = await Hospital.findById(hospital);
    if (!hospitalExists) {
        throw new ApiError(404, "Hospital not found");
    }

    // Verify doctor if provided
    if (doctor) {
        const doctorExists = await Doctor.findById(doctor);
        if (!doctorExists) {
            throw new ApiError(404, "Doctor not found");
        }
    }

    // Verify appointment if provided
    if (appointment) {
        const appointmentExists = await appointmentSystem.findById(appointment);
        if (!appointmentExists) {
            throw new ApiError(404, "Appointment not found");
        }
    }

    // Verify department if provided
    if (department) {
        const departmentExists = await Department.findById(department);
        if (!departmentExists) {
            throw new ApiError(404, "Department not found");
        }
    }

    // Generate bill number
    const billNumber = await Billing.generateBillNumber();

    // Create bill
    const bill = await Billing.create({
        billNumber,
        patient,
        hospital,
        doctor,
        appointment,
        department,
        services,
        taxPercentage: taxPercentage || 0,
        discountPercentage: discountPercentage || 0,
        discount: discount || 0,
        dueDate: dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
        insuranceDetails,
        notes,
        createdBy,
        billStatus: "Issued"
    });

    // Populate the bill with related data
    const populatedBill = await Billing.findById(bill._id)
        .populate("patient", "name age bloodGroup gender diagonsedWith address")
        .populate("hospital", "name address City")
        .populate("doctor", "name qualifications experienceInYear")
        .populate("department", "name specialization")
        .populate("appointment", "date time status")
        .populate("createdBy", "fullName email");

    return res
        .status(201)
        .json(new ApiResponse(201, populatedBill, "Bill created successfully"));
});

// 2. Get all bills
const getAllBills = asyncHandler(async (req, res) => {
    const { 
        paymentStatus, 
        billStatus, 
        patient, 
        hospital, 
        doctor,
        startDate,
        endDate,
        page = 1,
        limit = 10
    } = req.query;

    const filter = { isActive: true };

    if (paymentStatus) {
        filter.paymentStatus = paymentStatus;
    }
    if (billStatus) {
        filter.billStatus = billStatus;
    }
    if (patient) {
        filter.patient = patient;
    }
    if (hospital) {
        filter.hospital = hospital;
    }
    if (doctor) {
        filter.doctor = doctor;
    }
    if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) {
            filter.createdAt.$gte = new Date(startDate);
        }
        if (endDate) {
            filter.createdAt.$lte = new Date(endDate);
        }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const bills = await Billing.find(filter)
        .populate("patient", "name age bloodGroup gender")
        .populate("hospital", "name address City")
        .populate("doctor", "name qualifications")
        .populate("department", "name specialization")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));

    const total = await Billing.countDocuments(filter);

    return res
        .status(200)
        .json(new ApiResponse(200, {
            bills,
            pagination: {
                total,
                page: parseInt(page),
                limit: parseInt(limit),
                totalPages: Math.ceil(total / parseInt(limit))
            }
        }, "Bills fetched successfully"));
});

// 3. Get bill by ID
const getBillById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const bill = await Billing.findById(id)
        .populate("patient", "name age bloodGroup gender diagonsedWith address")
        .populate("hospital", "name address City pinCode")
        .populate("doctor", "name qualifications experienceInYear")
        .populate("department", "name specialization")
        .populate("appointment", "date time status")
        .populate("createdBy", "fullName email")
        .populate("updatedBy", "fullName email");

    if (!bill) {
        throw new ApiError(404, "Bill not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, bill, "Bill fetched successfully"));
});

// 4. Update bill
const updateBill = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const {
        services,
        taxPercentage,
        discountPercentage,
        discount,
        dueDate,
        insuranceDetails,
        notes,
        billStatus,
        updatedBy
    } = req.body;

    const bill = await Billing.findById(id);
    if (!bill) {
        throw new ApiError(404, "Bill not found");
    }

    // Don't allow updates to paid bills
    if (bill.paymentStatus === "Paid") {
        throw new ApiError(400, "Cannot update a paid bill");
    }

    // Update fields
    if (services) bill.services = services;
    if (taxPercentage !== undefined) bill.taxPercentage = taxPercentage;
    if (discountPercentage !== undefined) bill.discountPercentage = discountPercentage;
    if (discount !== undefined) bill.discount = discount;
    if (dueDate) bill.dueDate = dueDate;
    if (insuranceDetails) bill.insuranceDetails = insuranceDetails;
    if (notes) bill.notes = notes;
    if (billStatus) bill.billStatus = billStatus;
    if (updatedBy) bill.updatedBy = updatedBy;

    await bill.save();

    const updatedBill = await Billing.findById(id)
        .populate("patient", "name age bloodGroup gender")
        .populate("hospital", "name address City")
        .populate("doctor", "name qualifications")
        .populate("department", "name specialization");

    return res
        .status(200)
        .json(new ApiResponse(200, updatedBill, "Bill updated successfully"));
});

// 5. Delete bill (soft delete)
const deleteBill = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const bill = await Billing.findById(id);
    if (!bill) {
        throw new ApiError(404, "Bill not found");
    }

    // Don't allow deletion of paid bills
    if (bill.paymentStatus === "Paid") {
        throw new ApiError(400, "Cannot delete a paid bill");
    }

    bill.isActive = false;
    bill.billStatus = "Cancelled";
    await bill.save();

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Bill deleted successfully"));
});

// 6. Add payment to bill
const addPayment = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { amount, paymentMethod, transactionId, remarks } = req.body;

    if (!amount || !paymentMethod) {
        throw new ApiError(400, "Amount and payment method are required");
    }

    const bill = await Billing.findById(id);
    if (!bill) {
        throw new ApiError(404, "Bill not found");
    }

    if (bill.paymentStatus === "Paid") {
        throw new ApiError(400, "Bill is already fully paid");
    }

    if (amount <= 0) {
        throw new ApiError(400, "Payment amount must be greater than 0");
    }

    if (amount > bill.balanceAmount) {
        throw new ApiError(400, `Payment amount cannot exceed balance amount of ${bill.balanceAmount}`);
    }

    const paymentData = {
        amount,
        paymentMethod,
        transactionId,
        remarks,
        paymentDate: new Date()
    };

    await bill.addPayment(paymentData);

    const updatedBill = await Billing.findById(id)
        .populate("patient", "name age bloodGroup gender")
        .populate("hospital", "name address City")
        .populate("doctor", "name qualifications");

    return res
        .status(200)
        .json(new ApiResponse(200, updatedBill, "Payment added successfully"));
});

// 7. Get payment history for a bill
const getPaymentHistory = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const bill = await Billing.findById(id)
        .select("billNumber paymentHistory totalAmount paidAmount balanceAmount paymentStatus")
        .populate("patient", "name");

    if (!bill) {
        throw new ApiError(404, "Bill not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, {
            billNumber: bill.billNumber,
            patient: bill.patient,
            totalAmount: bill.totalAmount,
            paidAmount: bill.paidAmount,
            balanceAmount: bill.balanceAmount,
            paymentStatus: bill.paymentStatus,
            paymentHistory: bill.paymentHistory
        }, "Payment history fetched successfully"));
});

// 8. Get bills by patient
const getBillsByPatient = asyncHandler(async (req, res) => {
    const { patientId } = req.params;

    const bills = await Billing.find({ patient: patientId, isActive: true })
        .populate("hospital", "name address City")
        .populate("doctor", "name qualifications")
        .populate("department", "name specialization")
        .sort({ createdAt: -1 });

    const summary = {
        totalBills: bills.length,
        totalAmount: bills.reduce((sum, bill) => sum + bill.totalAmount, 0),
        totalPaid: bills.reduce((sum, bill) => sum + bill.paidAmount, 0),
        totalBalance: bills.reduce((sum, bill) => sum + bill.balanceAmount, 0),
        unpaidBills: bills.filter(b => b.paymentStatus === "Unpaid").length,
        partiallyPaidBills: bills.filter(b => b.paymentStatus === "Partially Paid").length,
        paidBills: bills.filter(b => b.paymentStatus === "Paid").length
    };

    return res
        .status(200)
        .json(new ApiResponse(200, { bills, summary }, "Patient bills fetched successfully"));
});

// 9. Get bills by hospital
const getBillsByHospital = asyncHandler(async (req, res) => {
    const { hospitalId } = req.params;
    const { startDate, endDate } = req.query;

    const filter = { hospital: hospitalId, isActive: true };

    if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) {
            filter.createdAt.$gte = new Date(startDate);
        }
        if (endDate) {
            filter.createdAt.$lte = new Date(endDate);
        }
    }

    const bills = await Billing.find(filter)
        .populate("patient", "name age bloodGroup")
        .populate("doctor", "name qualifications")
        .populate("department", "name specialization")
        .sort({ createdAt: -1 });

    const summary = {
        totalBills: bills.length,
        totalRevenue: bills.reduce((sum, bill) => sum + bill.totalAmount, 0),
        totalCollected: bills.reduce((sum, bill) => sum + bill.paidAmount, 0),
        totalPending: bills.reduce((sum, bill) => sum + bill.balanceAmount, 0),
        unpaidBills: bills.filter(b => b.paymentStatus === "Unpaid").length,
        partiallyPaidBills: bills.filter(b => b.paymentStatus === "Partially Paid").length,
        paidBills: bills.filter(b => b.paymentStatus === "Paid").length,
        overdueBills: bills.filter(b => b.billStatus === "Overdue").length
    };

    return res
        .status(200)
        .json(new ApiResponse(200, { bills, summary }, "Hospital bills fetched successfully"));
});

// 10. Get billing statistics
const getBillingStatistics = asyncHandler(async (req, res) => {
    const { hospitalId, startDate, endDate } = req.query;

    const filter = { isActive: true };

    if (hospitalId) {
        filter.hospital = hospitalId;
    }

    if (startDate || endDate) {
        filter.createdAt = {};
        if (startDate) {
            filter.createdAt.$gte = new Date(startDate);
        }
        if (endDate) {
            filter.createdAt.$lte = new Date(endDate);
        }
    }

    const bills = await Billing.find(filter);

    const statistics = {
        totalBills: bills.length,
        totalRevenue: bills.reduce((sum, bill) => sum + bill.totalAmount, 0),
        totalCollected: bills.reduce((sum, bill) => sum + bill.paidAmount, 0),
        totalPending: bills.reduce((sum, bill) => sum + bill.balanceAmount, 0),

        paymentStatusBreakdown: {
            unpaid: bills.filter(b => b.paymentStatus === "Unpaid").length,
            partiallyPaid: bills.filter(b => b.paymentStatus === "Partially Paid").length,
            paid: bills.filter(b => b.paymentStatus === "Paid").length,
            refunded: bills.filter(b => b.paymentStatus === "Refunded").length
        },

        billStatusBreakdown: {
            draft: bills.filter(b => b.billStatus === "Draft").length,
            issued: bills.filter(b => b.billStatus === "Issued").length,
            overdue: bills.filter(b => b.billStatus === "Overdue").length,
            paid: bills.filter(b => b.billStatus === "Paid").length,
            cancelled: bills.filter(b => b.billStatus === "Cancelled").length
        },

        averageBillAmount: bills.length > 0 ? bills.reduce((sum, bill) => sum + bill.totalAmount, 0) / bills.length : 0,

        collectionRate: bills.reduce((sum, bill) => sum + bill.totalAmount, 0) > 0
            ? (bills.reduce((sum, bill) => sum + bill.paidAmount, 0) / bills.reduce((sum, bill) => sum + bill.totalAmount, 0) * 100).toFixed(2)
            : 0
    };

    return res
        .status(200)
        .json(new ApiResponse(200, statistics, "Billing statistics fetched successfully"));
});

// 11. Get overdue bills
const getOverdueBills = asyncHandler(async (req, res) => {
    const { hospitalId } = req.query;

    const filter = {
        isActive: true,
        billStatus: "Overdue",
        paymentStatus: { $ne: "Paid" }
    };

    if (hospitalId) {
        filter.hospital = hospitalId;
    }

    const overdueBills = await Billing.find(filter)
        .populate("patient", "name age bloodGroup gender")
        .populate("hospital", "name address City")
        .populate("doctor", "name qualifications")
        .sort({ dueDate: 1 });

    const totalOverdueAmount = overdueBills.reduce((sum, bill) => sum + bill.balanceAmount, 0);

    return res
        .status(200)
        .json(new ApiResponse(200, {
            overdueBills,
            totalOverdueBills: overdueBills.length,
            totalOverdueAmount
        }, "Overdue bills fetched successfully"));
});

// 12. Generate invoice (get formatted bill data)
const generateInvoice = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const bill = await Billing.findById(id)
        .populate("patient", "name age bloodGroup gender diagonsedWith address")
        .populate("hospital", "name address City pinCode")
        .populate("doctor", "name qualifications experienceInYear")
        .populate("department", "name specialization contactNumber")
        .populate("appointment", "date time status")
        .populate("createdBy", "fullName email");

    if (!bill) {
        throw new ApiError(404, "Bill not found");
    }

    // Format invoice data
    const invoice = {
        invoiceNumber: bill.billNumber,
        invoiceDate: bill.createdAt,
        dueDate: bill.dueDate,

        hospital: {
            name: bill.hospital.name,
            address: bill.hospital.address,
            city: bill.hospital.City,
            pinCode: bill.hospital.pinCode
        },

        patient: {
            name: bill.patient.name,
            age: bill.patient.age,
            bloodGroup: bill.patient.bloodGroup,
            gender: bill.patient.gender,
            address: bill.patient.address,
            diagnosis: bill.patient.diagonsedWith
        },

        doctor: bill.doctor ? {
            name: bill.doctor.name,
            qualifications: bill.doctor.qualifications
        } : null,

        department: bill.department ? {
            name: bill.department.name,
            specialization: bill.department.specialization
        } : null,

        services: bill.services.map(service => ({
            serviceName: service.serviceName,
            serviceType: service.serviceType,
            description: service.description,
            quantity: service.quantity,
            unitPrice: service.unitPrice,
            totalPrice: service.totalPrice,
            discount: service.discount,
            discountedPrice: service.discountedPrice
        })),

        financialSummary: {
            subtotal: bill.subtotal,
            discount: bill.discount,
            discountPercentage: bill.discountPercentage,
            tax: bill.tax,
            taxPercentage: bill.taxPercentage,
            totalAmount: bill.totalAmount,
            paidAmount: bill.paidAmount,
            balanceAmount: bill.balanceAmount
        },

        paymentStatus: bill.paymentStatus,
        billStatus: bill.billStatus,

        paymentHistory: bill.paymentHistory,

        insuranceDetails: bill.insuranceDetails,

        notes: bill.notes
    };

    return res
        .status(200)
        .json(new ApiResponse(200, invoice, "Invoice generated successfully"));
});

// 13. Update insurance claim status
const updateInsuranceClaim = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { claimStatus, claimAmount } = req.body;

    const bill = await Billing.findById(id);
    if (!bill) {
        throw new ApiError(404, "Bill not found");
    }

    if (!bill.insuranceDetails || !bill.insuranceDetails.policyNumber) {
        throw new ApiError(400, "No insurance details found for this bill");
    }

    if (claimStatus) {
        bill.insuranceDetails.claimStatus = claimStatus;
    }
    if (claimAmount !== undefined) {
        bill.insuranceDetails.claimAmount = claimAmount;
    }

    await bill.save();

    return res
        .status(200)
        .json(new ApiResponse(200, bill, "Insurance claim updated successfully"));
});

export {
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
};

