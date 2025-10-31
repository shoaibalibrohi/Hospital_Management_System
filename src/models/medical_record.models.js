import mongoose from "mongoose";
// import { Patient } from "./patient.models";

const medical_record_schema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    reports: {
        type: Number,
        required: true
    },
    PatientDetail: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Patient"
    }

}, {timestamps: true})

export const MedicalRecord = mongoose.model(
    'MedicalRecord', medical_record_schema
)