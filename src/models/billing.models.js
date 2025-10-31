import mongoose from "mongoose";

const serviceItemSchema = new mongoose.Schema({
    serviceName: {
        type: String,
        required: true,
        trim: true
    },
    serviceType: {
        type: String,
        enum: [
            "Consultation",
            "Surgery",
            "Laboratory Test",
            "Radiology",
            "Medication",
            "Room Charges",
            "Emergency Services",
            "Physiotherapy",
            "Diagnostic",
            "Other"
        ],
        required: true
    },
    description: {
        type: String,
        trim: true
    },
    quantity: {
        type: Number,
        required: true,
        min: 1,
        default: 1
    },
    unitPrice: {
        type: Number,
        required: true,
        min: 0
    },
    totalPrice: {
        type: Number,
        required: true,
        min: 0
    },
    discount: {
        type: Number,
        default: 0,
        min: 0,
        max: 100 // Percentage
    },
    discountedPrice: {
        type: Number,
        default: 0
    }
}, { _id: true });

const paymentSchema = new mongoose.Schema({
    paymentDate: {
        type: Date,
        required: true,
        default: Date.now
    },
    amount: {
        type: Number,
        required: true,
        min: 0
    },
    paymentMethod: {
        type: String,
        enum: ["Cash", "Credit Card", "Debit Card", "UPI", "Net Banking", "Insurance", "Cheque", "Other"],
        required: true
    },
    transactionId: {
        type: String,
        trim: true
    },
    paymentStatus: {
        type: String,
        enum: ["Success", "Failed", "Pending"],
        default: "Success"
    },
    remarks: {
        type: String,
        trim: true
    }
}, { _id: true, timestamps: true });

const billingSchema = new mongoose.Schema({
    billNumber: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Patient",
        required: true
    },

    hospital: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Hospital",
        required: true
    },

    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctor"
    },

    appointment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Appointment"
    },

    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department"
    },

    services: [serviceItemSchema],

    // Financial Details
    subtotal: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    },

    tax: {
        type: Number,
        default: 0,
        min: 0
    },

    taxPercentage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },

    discount: {
        type: Number,
        default: 0,
        min: 0
    },

    discountPercentage: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
    },

    totalAmount: {
        type: Number,
        required: true,
        min: 0
    },

    paidAmount: {
        type: Number,
        default: 0,
        min: 0
    },

    balanceAmount: {
        type: Number,
        default: 0,
        min: 0
    },

    // Payment Information
    paymentStatus: {
        type: String,
        enum: ["Unpaid", "Partially Paid", "Paid", "Refunded", "Cancelled"],
        default: "Unpaid"
    },

    paymentHistory: [paymentSchema],

    dueDate: {
        type: Date
    },

    // Bill Status
    billStatus: {
        type: String,
        enum: ["Draft", "Issued", "Overdue", "Paid", "Cancelled"],
        default: "Draft"
    },

    // Insurance Details
    insuranceDetails: {
        insuranceProvider: {
            type: String,
            trim: true
        },
        policyNumber: {
            type: String,
            trim: true
        },
        claimAmount: {
            type: Number,
            default: 0,
            min: 0
        },
        claimStatus: {
            type: String,
            enum: ["Not Claimed", "Pending", "Approved", "Rejected"],
            default: "Not Claimed"
        }
    },

    // Additional Information
    notes: {
        type: String,
        trim: true
    },

    isActive: {
        type: Boolean,
        default: true
    },

    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    },

    updatedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }

}, { timestamps: true });

// Indexes for faster queries
billingSchema.index({ billNumber: 1 });
billingSchema.index({ patient: 1 });
billingSchema.index({ hospital: 1 });
billingSchema.index({ doctor: 1 });
billingSchema.index({ paymentStatus: 1 });
billingSchema.index({ billStatus: 1 });
billingSchema.index({ createdAt: -1 });
billingSchema.index({ dueDate: 1 });

// Pre-save middleware to calculate totals
billingSchema.pre("save", function(next) {
    // Calculate subtotal from services
    if (this.services && this.services.length > 0) {
        this.subtotal = this.services.reduce((total, service) => {
            // Calculate service total price
            service.totalPrice = service.quantity * service.unitPrice;
            
            // Apply discount if any
            if (service.discount > 0) {
                service.discountedPrice = service.totalPrice - (service.totalPrice * service.discount / 100);
            } else {
                service.discountedPrice = service.totalPrice;
            }
            
            return total + service.discountedPrice;
        }, 0);
    }

    // Apply overall discount
    let discountAmount = 0;
    if (this.discountPercentage > 0) {
        discountAmount = this.subtotal * this.discountPercentage / 100;
    } else if (this.discount > 0) {
        discountAmount = this.discount;
    }

    // Calculate tax
    let taxAmount = 0;
    if (this.taxPercentage > 0) {
        taxAmount = (this.subtotal - discountAmount) * this.taxPercentage / 100;
    } else if (this.tax > 0) {
        taxAmount = this.tax;
    }

    // Calculate total amount
    this.totalAmount = this.subtotal - discountAmount + taxAmount;

    // Calculate balance amount
    this.balanceAmount = this.totalAmount - this.paidAmount;

    // Update payment status based on amounts
    if (this.paidAmount === 0) {
        this.paymentStatus = "Unpaid";
    } else if (this.paidAmount >= this.totalAmount) {
        this.paymentStatus = "Paid";
        this.billStatus = "Paid";
    } else if (this.paidAmount > 0 && this.paidAmount < this.totalAmount) {
        this.paymentStatus = "Partially Paid";
    }

    // Check if bill is overdue
    if (this.dueDate && this.dueDate < new Date() && this.paymentStatus !== "Paid") {
        this.billStatus = "Overdue";
    }

    next();
});

// Method to add payment
billingSchema.methods.addPayment = function(paymentData) {
    this.paymentHistory.push(paymentData);
    this.paidAmount += paymentData.amount;
    return this.save();
};

// Method to generate bill number
billingSchema.statics.generateBillNumber = async function() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    
    // Find the last bill number for this month
    const lastBill = await this.findOne({
        billNumber: new RegExp(`^BILL-${year}${month}`)
    }).sort({ billNumber: -1 });

    let sequence = 1;
    if (lastBill) {
        const lastSequence = parseInt(lastBill.billNumber.split('-')[2]);
        sequence = lastSequence + 1;
    }

    return `BILL-${year}${month}-${String(sequence).padStart(4, '0')}`;
};

export const Billing = mongoose.model("Billing", billingSchema);

