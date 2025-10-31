import mongoose from "mongoose"

const hospitalSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    
    address: {
        type: String,
        required: true
    },
    specialization: {
        type: String,
    },
    City: {
        type: String,
        required: true
    },

    pinCode: {
        type: String,
        required: true
    },
    department: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Department'
        }
    ],

    doctorsInHospital: [
        {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Doctor'
        }
    ]
}, {timestamps: true})

export const Hospital = mongoose.model("Hospital", hospitalSchema)