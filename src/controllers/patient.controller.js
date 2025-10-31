import { asyncHandler } from "../utils/asyanHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Patient } from "../models/patient.models.js";
import { Doctor } from "../models/doctor.models.js";
import { Hospital } from "../models/hospital.models.js";


const createPatient = asyncHandler(async (req, res) => {
    console.log("Request Body:", req.body);
    const {name, age, bloodGroup, gender, diagonsedWith, address, admitted, TreatedBydoctor} = req.body;

    if(!name || !age || !bloodGroup || !gender){
        throw new ApiError(400, "All fields are required")
    }

    const patient = await Patient.create({
        name,
         age,
         bloodGroup,
         gender,
         diagonsedWith,
         address,
        admitted: admitted || null,
        TreatedBydoctor: TreatedBydoctor || null
    });

    
    return res.status(201).json(new ApiResponse(201, patient, "Patient created successfully"));
})

const getAllPatients = asyncHandler(async (req, res) => {
    const patients = await Patient.find().populate("admitted", "name address City")
    .populate("TreatedBydoctor", "name salary qualifications avatar experienceInYear worksInHospitals")
    return res.status(200).json(new ApiResponse(200, patients, "Patients fetched successfully"))
})


const getPatientById = asyncHandler(async (req, res) => {
    const {id} = req.params;
    const patient = await Patient.findById(id).populate("admitted", "name address City")
    .populate("TreatedBydoctor", "name salary qualifications avatar experienceInYear worksInHospitals")
    return res.status(200).json(new ApiResponse(200, patient, "Patient fetched successfully"))
})

const updatePatient = asyncHandler(async (req, res) => {
    const {id} = req.params;
    const {name, age, bloodGroup, gender, diagonsedWith, address, admitted, TreatedBydoctor} = req.body;

    const patient = await Patient.findByIdAndUpdate(
        id,
        {
            $set: {
                name,
                age,
                bloodGroup,
                gender,
                diagonsedWith,
                address,
                admitted,
                TreatedBydoctor
            }
        },
        {new: true, runValidators: true}
    ).populate("admitted", "name address City")
     .populate("TreatedBydoctor", "name qualifications experienceInYear");

    if(!patient){
        throw new ApiError(404, "Patient not found")
    }

    return res.status(200).json(
        new ApiResponse(200, patient, "Patient updated successfully")
    )
})

const deletePatient = asyncHandler(async (req, res) => {
    const {id} = req.params;

    const patient = await Patient.findByIdAndDelete(id);

    if(!patient){
        throw new ApiError(404, "Patient not found")
    }

    return res.status(200).json(
        new ApiResponse(200, {}, "Patient deleted successfully")
    )
})



export {createPatient,
    getAllPatients,
    getPatientById,
    updatePatient,
    deletePatient
}