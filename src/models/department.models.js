import mongoose from "mongoose";

const departmentSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    
    description: {
        type: String,
        trim: true
    },

    specialization: {
        type: String,
        required: true,
        enum: [
            "Cardiology",
            "Neurology",
            "Orthopedics",
            "Pediatrics",
            "Gynecology",
            "Dermatology",
            "Oncology",
            "Radiology",
            "Pathology",
            "Emergency Medicine",
            "General Surgery",
            "Internal Medicine",
            "Psychiatry",
            "Ophthalmology",
            "ENT",
            "Urology",
            "Nephrology",
            "Gastroenterology",
            "Pulmonology",
            "Endocrinology",
            "Anesthesiology",
            "General Practice",
            "Other"
        ]
    },

    headOfDepartment: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        default: null
    },

    doctors: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Doctor'
        }
    ],

    hospital: 
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Hospital',
            required: true
        }
    ,

    facilities: [
        {
            type: String,
            trim: true
        }
    ],

    contactNumber: {
        type: String,
        trim: true
    },

    email: {
        type: String,
        trim: true,
        lowercase: true
    },

    isActive: {
        type: Boolean,
        default: true
    },

    numberOfBeds: {
        type: Number,
        default: 0,
        min: 0
    },

    operatingHours: {
        start: {
            type: String,
            default: "09:00"
        },
        end: {
            type: String,
            default: "17:00"
        }
    }

}, { timestamps: true });

// Index for faster queries
departmentSchema.index({ name: 1, hospital: 1 }, { unique: true }); // Unique per hospital
departmentSchema.index({ specialization: 1 });
departmentSchema.index({ hospital: 1 });
departmentSchema.index({ isActive: 1 });

export const Department = mongoose.model("Department", departmentSchema);

