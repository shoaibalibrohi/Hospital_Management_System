import mongoose from "mongoose"

const doctorSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    avatar: {
        type: String,
        required: true
    },
    salary: {
        type: Number,
        required: true
    },
    qualifications: {
        type: String,
        required: true
    },
    experienceInYear: {
        type: Number,
        default: 0
    },
    // Primary department where doctor works
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        required: true
    },
    // Primary hospital where doctor works
    hospital: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Hospital',
        required: true
    },
    // Additional hospitals where doctor may work (for visiting doctors)
    worksInHospitals: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Hospital'
        }
    ],
    // Specialization (should match department specialization)
    specialization: {
        type: String,
        required: true
    },
    // Contact information
    contactNumber: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true
    },
    // Availability
    isAvailable: {
        type: Boolean,
        default: true
    },
    // Working hours
    workingHours: {
        start: {
            type: String,
            default: "09:00"
        },
        end: {
            type: String,
            default: "17:00"
        }
    }

}, {timestamps: true})

// Indexes for faster queries
doctorSchema.index({ department: 1 });
doctorSchema.index({ hospital: 1 });
doctorSchema.index({ specialization: 1 });
doctorSchema.index({ isAvailable: 1 });

export const Doctor = mongoose.model("Doctor", doctorSchema)