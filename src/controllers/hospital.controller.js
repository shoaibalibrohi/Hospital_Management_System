import { asyncHandler } from "../utils/asyanHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { Hospital } from "../models/hospital.models.js";
import { Doctor } from "../models/doctor.models.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Department } from "../models/department.models.js";




const createHospital = asyncHandler(async (req, res) => {
    console.log("Request Body:", req.body);
    const {name, address, specialization, City, pinCode, doctorsInHospital} = req.body;

    if(!name || !address || !City || !pinCode){
        throw new ApiError(400, "All fields are required")
    }

    const avatarLocalPath = req.file?.path

    const avatar = avatarLocalPath
    ? await uploadOnCloudinary(avatarLocalPath)
    : null;

    if(!avatar){
        throw new ApiError(400, "Avatar is required")
    }

    const hospital = await Hospital.create({
        name,
        address,
        specialization,
        City,
        pinCode,
        avatar: avatar.url,
        doctorsInHospital: doctorsInHospital || []
    })

    res
    .status(201)
    .json(new ApiResponse(201, hospital, "Hospital created successfully"))
    
})

const getAllHospitals = asyncHandler(async (req, res) => {
    const hospitals = await Hospital.find();
    res.status(200).json(new ApiResponse(200, hospitals, "Hospitals fetched successfully"))
})

const addDoctorToHospital = asyncHandler(async (req, res) => {
    const {id} = req.params;
    const {doctorId} = req.body;

    if(!doctorId){
        throw new ApiError(400, "Doctor ID is required")
    }

    // Check if doctor exists
    const doctor = await Doctor.findById(doctorId);
    if(!doctor){
        throw new ApiError(404, "Doctor not found")
    }

    // Add doctor to hospital
    const hospital = await Hospital.findByIdAndUpdate(
        id,
        {
            $addToSet: { doctorsInHospital: doctorId } // $addToSet prevents duplicates
        },
        { new: true }
    ).populate("doctorsInHospital", "name qualifications experienceInYear");

    if(!hospital){
        throw new ApiError(404, "Hospital not found")
    }

    // Also update the doctor's worksInHospitals array
    await Doctor.findByIdAndUpdate(
        doctorId,
        {
            $addToSet: { worksInHospitals: id }
        }
    );

    return res.status(200).json(
        new ApiResponse(200, hospital, "Doctor added to hospital successfully")
    )
})

// 8. NEW: Get departments by hospital
const getDepartmentsByHospital = asyncHandler(async (req, res) => {
    const { hospitalId } = req.params;

    const departments = await Department
        .find({ hospital: hospitalId, isActive: true })
        .populate("headOfDepartment", "name qualifications experienceInYear")
        .populate("doctors", "name qualifications")
        .sort({ name: 1 });

    return res
        .status(200)
        .json(new ApiResponse(200, departments, "Hospital departments fetched successfully"));
});

const HospitalDetailsById = asyncHandler(async (req, res) => {
    const {id} = req.params;

    const hospital = await Hospital.findById(id).populate("doctorsInHospital", "name salary qualifications experienceInYear")

    if(!hospital){
        throw new ApiError(404, "Hospital not found")
    }

    const doctorsCount = hospital.doctorsInHospital.length;

    return res.status(200).json(
        new ApiResponse(200,{
            hospital: hospital.name,
            address: hospital.address,
            City: hospital.City,
            totalDoctors: doctorsCount,
            doctors: hospital.doctorsInHospital
        }, "Doctors count fetched successfully")
    )
})

const deleteHospital = asyncHandler(async (req, res) => {
    const {id} = req.params;

    const hospital = await Hospital.findByIdAndDelete(id);

    if(!hospital){
        throw new ApiError(404, "Hospital not found")
    }
 
return res.status(200).json(
    new ApiResponse(200, hospital, "Hospital deleted successfully")
)
})



export {createHospital,
    getDepartmentsByHospital,
    getAllHospitals,
    addDoctorToHospital,
     HospitalDetailsById,
     deleteHospital
}