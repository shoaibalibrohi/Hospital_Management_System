import mongoose from "mongoose";

const patientSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    diagonsedWith: {
        type: String,
        required: true
    },
    address: {
        type: String,
        required: true
    },
    age: {
        type: Number,
        required: true
    },
    bloodGroup: {
        type: String,
        required: true
    },
    gender: {
        type: String,
        enum: ["Male", "Female", "Other"],
        required: true
    },
    // Hospital where patient is admitted
    admitted: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Hospital"
    },
    // Primary doctor treating the patient
    TreatedBydoctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Doctor"
    },
    // Department where patient is being treated
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Department"
    },
    // Contact information
    phoneNumber: {
        type: String,
        trim: true
    },
    email: {
        type: String,
        trim: true,
        lowercase: true
    },
    // Emergency contact
    emergencyContact: {
        name: {
            type: String,
            trim: true
        },
        relationship: {
            type: String,
            trim: true
        },
        phoneNumber: {
            type: String,
            trim: true
        }
    },
    // Medical history
    medicalHistory: {
        type: String,
        trim: true
    },
    // Allergies
    allergies: {
        type: String,
        trim: true
    },
    // Current medications
    currentMedications: {
        type: String,
        trim: true
    }

}, {timestamps: true})

// Indexes for faster queries
patientSchema.index({ admitted: 1 });
patientSchema.index({ TreatedBydoctor: 1 });
patientSchema.index({ department: 1 });

export const Patient = mongoose.model("Patient", patientSchema)