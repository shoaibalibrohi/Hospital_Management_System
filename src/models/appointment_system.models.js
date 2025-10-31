import mongoose from 'mongoose'

const appointmentSchema = new mongoose.Schema({
    patient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Patient',
        required: true
    },

    doctor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Doctor',
        required: true
    },

    // Department where appointment is scheduled
    department: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Department',
        required: true
    },

    // Hospital where appointment is scheduled
    hospital: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Hospital',
        required: true
    },

    date: {
        type: String,
        required: true
    },

    time: {
        type: String,
        required: true,
        match: /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/
    },

    // Reason for appointment
    reason: {
        type: String,
        trim: true
    },

    // Appointment type
    appointmentType: {
        type: String,
        enum: ['consultation', 'follow-up', 'emergency', 'routine-checkup', 'surgery'],
        default: 'consultation'
    },

    status: {
        type: String,
        enum: ['pending', 'confirmed', 'completed', 'cancelled'],
        default: 'pending'
    },

    // Notes from doctor
    notes: {
        type: String,
        trim: true
    },

    createdAt: {
        type: Date,
        default: Date.now
    }


},  {
        timestamps: true
    })

// Indexes for faster queries
appointmentSchema.index({ doctor: 1, date: 1, time: 1});
appointmentSchema.index({ patient: 1 });
appointmentSchema.index({ department: 1 });
appointmentSchema.index({ hospital: 1 });
appointmentSchema.index({ status: 1 });
appointmentSchema.index({ date: 1 });

export const appointmentSystem = mongoose.model('Appointment', appointmentSchema)