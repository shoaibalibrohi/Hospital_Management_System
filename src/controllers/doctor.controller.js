import { asyncHandler } from "../utils/asyanHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { Doctor } from "../models/doctor.models.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Hospital } from "../models/hospital.models.js";
import { Department } from "../models/department.models.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { response } from "express";



const createDoctor = asyncHandler(async (req, res) => {
    console.log("Request Body:", req.body);
    const {
        name,
        salary,
        qualifications,
        experienceInYear,
        department,
        hospital,
        specialization,
        contactNumber,
        email,
        worksInHospitals,
        workingHours
    } = req.body;

    // Validate required fields
    if(!name || !salary || !qualifications || !department || !hospital || !specialization){
        throw new ApiError(400, "Name, salary, qualifications, department, hospital, and specialization are required")
    }

    // Verify department exists
    const departmentExists = await Department.findById(department);
    if(!departmentExists){
        throw new ApiError(404, "Department not found")
    }

    // Verify hospital exists
    const hospitalExists = await Hospital.findById(hospital);
    if(!hospitalExists){
        throw new ApiError(404, "Hospital not found")
    }

    // Verify department belongs to the hospital
    if(departmentExists.hospital.toString() !== hospital){
        throw new ApiError(400, "Department does not belong to the selected hospital")
    }

    console.log("Name: ", name, "Department: ", department, "Hospital: ", hospital)

    const avatarLocalPath = req.file?.path;

    const avatar = avatarLocalPath
    ? await uploadOnCloudinary(avatarLocalPath)
    : null;

    console.log("Avatar: ", avatar)

    if(!avatar){
        throw new ApiError(400, "Avatar is required")
    }

    // Create doctor
    const doctor = await Doctor.create({
        name,
        salary,
        qualifications,
        avatar: avatar.url,
        experienceInYear: experienceInYear || 0,
        department,
        hospital,
        specialization,
        contactNumber,
        email,
        worksInHospitals: worksInHospitals || [],
        workingHours: workingHours || { start: "09:00", end: "17:00" }
    })

    // Add doctor to department's doctors array
    await Department.findByIdAndUpdate(
        department,
        { $addToSet: { doctors: doctor._id } }
    );

    // Populate the response
    const populatedDoctor = await Doctor.findById(doctor._id)
        .populate("department", "name specialization")
        .populate("hospital", "name address City")
        .populate("worksInHospitals", "name address City");

    res
    .status(201)
    .json(new ApiResponse(201, populatedDoctor, "Doctor created successfully"))

    })

const getAllDoctors = asyncHandler(async (req, res) => {
    const { department, hospital, specialization, isAvailable } = req.query;

    const filter = {};
    if(department) filter.department = department;
    if(hospital) filter.hospital = hospital;
    if(specialization) filter.specialization = specialization;
    if(isAvailable !== undefined) filter.isAvailable = isAvailable === 'true';

    const doctors = await Doctor.find(filter)
        .populate("department", "name specialization")
        .populate("hospital", "name address City")
        .populate("worksInHospitals", "name address City")
        .sort({ name: 1 });

    return res.status(200).json(
        new ApiResponse(200, doctors, "Doctors fetched successfully")
    )
})

const getDoctorById = asyncHandler(async (req, res) => {
    const {id} = req.params;

    const doctor = await Doctor.findById(id)
        .populate("department", "name specialization")
        .populate("hospital", "name address City")
        .populate("worksInHospitals", "name address City");

    if(!doctor){
        throw new ApiError(404, "Doctor not found")
    }

    return res.status(200).json(
        new ApiResponse(200, doctor, "Doctor fetched successfully")
    )
})

const updateDoctor = asyncHandler(async (req, res) => {
    const {id} = req.params;
    const {
        name,
        salary,
        qualifications,
        avatar,
        experienceInYear,
        department,
        hospital,
        specialization,
        contactNumber,
        email,
        isAvailable,
        workingHours,
        worksInHospitals
    } = req.body;

    // Get current doctor to check department change
    const currentDoctor = await Doctor.findById(id);
    if(!currentDoctor){
        throw new ApiError(404, "Doctor not found")
    }

    // If department is being changed, verify it exists and belongs to hospital
    if(department && department !== currentDoctor.department.toString()){
        const departmentExists = await Department.findById(department);
        if(!departmentExists){
            throw new ApiError(404, "Department not found")
        }

        if(hospital && departmentExists.hospital.toString() !== hospital){
            throw new ApiError(400, "Department does not belong to the selected hospital")
        }

        // Remove doctor from old department
        await Department.findByIdAndUpdate(
            currentDoctor.department,
            { $pull: { doctors: id } }
        );

        // Add doctor to new department
        await Department.findByIdAndUpdate(
            department,
            { $addToSet: { doctors: id } }
        );
    }

    const updateData = {};
    if(name) updateData.name = name;
    if(salary) updateData.salary = salary;
    if(qualifications) updateData.qualifications = qualifications;
    if(avatar) updateData.avatar = avatar;
    if(experienceInYear !== undefined) updateData.experienceInYear = experienceInYear;
    if(department) updateData.department = department;
    if(hospital) updateData.hospital = hospital;
    if(specialization) updateData.specialization = specialization;
    if(contactNumber) updateData.contactNumber = contactNumber;
    if(email) updateData.email = email;
    if(isAvailable !== undefined) updateData.isAvailable = isAvailable;
    if(workingHours) updateData.workingHours = workingHours;
    if(worksInHospitals) updateData.worksInHospitals = worksInHospitals;

    const doctor = await Doctor.findByIdAndUpdate(
        id,
        { $set: updateData },
        {new: true, runValidators: true}
    )
    .populate("department", "name specialization")
    .populate("hospital", "name address City")
    .populate("worksInHospitals", "name address City");

    return res.status(200).json(
        new ApiResponse(200, doctor, "Doctor updated successfully")
    )
})

const deleteDoctor = asyncHandler(async (req, res) => {
    const {id} = req.params;

    const doctor = await Doctor.findById(id);

    if(!doctor){
        throw new ApiError(404, "Doctor not found")
    }

    // Remove doctor from department's doctors array
    if(doctor.department){
        await Department.findByIdAndUpdate(
            doctor.department,
            { $pull: { doctors: id } }
        );
    }

    // Delete the doctor
    await Doctor.findByIdAndDelete(id);

    return res.status(200).json(
        new ApiResponse(200, {}, "Doctor deleted successfully")
    )
})

// Get doctors by department
const getDoctorsByDepartment = asyncHandler(async (req, res) => {
    const { departmentId } = req.params;

    const doctors = await Doctor.find({ department: departmentId, isAvailable: true })
        .populate("department", "name specialization")
        .populate("hospital", "name address City")
        .sort({ name: 1 });

    return res.status(200).json(
        new ApiResponse(200, doctors, "Doctors fetched successfully")
    )
})

// Get doctors by hospital
const getDoctorsByHospital = asyncHandler(async (req, res) => {
    const { hospitalId } = req.params;

    const doctors = await Doctor.find({ hospital: hospitalId })
        .populate("department", "name specialization")
        .populate("hospital", "name address City")
        .sort({ name: 1 });

    return res.status(200).json(
        new ApiResponse(200, doctors, "Doctors fetched successfully")
    )
})


export {
    createDoctor,
    getAllDoctors,
    getDoctorById,
    updateDoctor,
    deleteDoctor,
    getDoctorsByDepartment,
    getDoctorsByHospital
}