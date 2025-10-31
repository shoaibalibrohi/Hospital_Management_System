import { asyncHandler } from "../utils/asyanHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { Department } from "../models/department.models.js";
import { Doctor } from "../models/doctor.models.js";
import { Hospital } from "../models/hospital.models.js";

// Create a new department
const createDepartment = asyncHandler(async (req, res) => {
    console.log("Request Body:", req.body);
    const {
        name,
        description,
        specialization,
        hospital,
        headOfDepartment,
        doctors,
        hospitals,
        facilities,
        contactNumber,
        email,
        numberOfBeds,
        operatingHours
    } = req.body;

    // Validate required fields
    if (!name || !specialization || !hospital) {
        throw new ApiError(400, "Name, description, hopital and specialization are required");
    }

    const hospitalExists = await Hospital.findById(hospital);
    if (!hospitalExists) {
        throw new ApiError(404, "Hospital not found");
    }

    
    // Check if department with same name already exists
    const existingDepartment = await Department.findOne({ name, hospital });
    if (existingDepartment) {
        throw new ApiError(400, "Department with this name already exists");
    }

    // Validate head of department if provided
    if (headOfDepartment) {
        const doctor = await Doctor.findById(headOfDepartment);
        if (!doctor) {
            throw new ApiError(404, "Head of department (doctor) not found");
        }
    }

    // Validate doctors if provided
    // if (doctors && doctors.length > 0) {
    //     for (const doctorId of doctors) {
    //         const doctor = await Doctor.findById(doctorId);
    //         if (!doctor) {
    //             throw new ApiError(404, `Doctor with ID ${doctorId} not found`);
    //         }
    //     }
    // }

    // // Validate hospitals if provided
    // if (hospitals && hospitals.length > 0) {
    //     for (const hospitalId of hospitals) {
    //         const hospital = await Hospital.findById(hospitalId);
    //         if (!hospital) {
    //             throw new ApiError(404, `Hospital with ID ${hospitalId} not found`);
    //         }
    //     }
    // }

    // Create department
    const department = await Department.create({
        name,
        description,
        specialization,
        hospital,
        headOfDepartment: headOfDepartment || null,
        doctors: doctors || [],
        hospitals: hospitals || [],
        facilities: facilities || [],
        contactNumber,
        email,
        numberOfBeds: numberOfBeds || 0,
        operatingHours: operatingHours || { start: "09:00", end: "17:00" }
    });

    await Hospital.findByIdAndUpdate(
        hospital,
        { $addToSet: { departments: department._id } }
    );
    

    // Populate the department with related data
    const populatedDepartment = await Department
        .findById(department._id)
        .populate("hospital", "name address City")
        .populate("headOfDepartment", "name qualifications experienceInYear")
        .populate("doctors", "name qualifications experienceInYear");

    return res
        .status(201)
        .json(new ApiResponse(201, populatedDepartment, "Department created successfully"));
});

// Get all departments
const getAllDepartments = asyncHandler(async (req, res) => {
    const { isActive, specialization, hospital } = req.query;

    const filter = {};
    if (isActive !== undefined) {
        filter.isActive = isActive === 'true';
    }
    if (specialization) {
        filter.specialization = specialization;
    }
    if (hospital) {
        filter.hospital = hospital;  // Filter by hospital
    }

    const departments = await Department
        .find(filter)
        .populate("hospital", "name address City")  // Changed from hospitals to hospital
        .populate("headOfDepartment", "name qualifications experienceInYear")
        .populate("doctors", "name qualifications experienceInYear")
        .sort({ name: 1 });

    return res
        .status(200)
        .json(new ApiResponse(200, departments, "Departments fetched successfully"));
});

// Get department by ID
const getDepartmentById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const department = await Department
        .findById(id)
        .populate("headOfDepartment", "name qualifications experienceInYear avatar")
        .populate("doctors", "name qualifications experienceInYear avatar")
        .populate("hospitals", "name address City specialization");

    if (!department) {
        throw new ApiError(404, "Department not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, department, "Department fetched successfully"));
});

// Update department
const updateDepartment = asyncHandler(async (req, res) => {
   const { id } = req.params;
    const {
        name,
        description,
        specialization,
        hospital,  // Can change hospital
        headOfDepartment,
        facilities,
        contactNumber,
        email,
        isActive,
        numberOfBeds,
        operatingHours
    } = req.body;

    const existingDepartment = await Department.findById(id);
    if (!existingDepartment) {
        throw new ApiError(404, "Department not found");
    }

    // If changing hospital
    if (hospital && hospital !== existingDepartment.hospital.toString()) {
        const newHospital = await Hospital.findById(hospital);
        if (!newHospital) {
            throw new ApiError(404, "New hospital not found");
        }
        
        // Remove from old hospital
        await Hospital.findByIdAndUpdate(
            existingDepartment.hospital,
            { $pull: { departments: id } }
        );
        
        // Add to new hospital
        await Hospital.findByIdAndUpdate(
            hospital,
            { $addToSet: { departments: id } }
        );
    }

    // Build update object
    const updateData = {};
    if (name) updateData.name = name;
    if (description) updateData.description = description;
    if (specialization) updateData.specialization = specialization;
    if (hospital) updateData.hospital = hospital;
    if (headOfDepartment !== undefined) updateData.headOfDepartment = headOfDepartment;
    if (facilities) updateData.facilities = facilities;
    if (contactNumber) updateData.contactNumber = contactNumber;
    if (email) updateData.email = email;
    if (isActive !== undefined) updateData.isActive = isActive;
    if (numberOfBeds !== undefined) updateData.numberOfBeds = numberOfBeds;
    if (operatingHours) updateData.operatingHours = operatingHours;

    const department = await Department
        .findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true, runValidators: true }
        )
        .populate("hospital", "name address City")
        .populate("headOfDepartment", "name qualifications experienceInYear")
        .populate("doctors", "name qualifications experienceInYear");

    return res
        .status(200)
        .json(new ApiResponse(200, department, "Department updated successfully"));
});


// Delete department
const deleteDepartment = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const department = await Department.findById(id);
    if (!department) {
        throw new ApiError(404, "Department not found");
    }

    // Remove department from hospital
    await Hospital.findByIdAndUpdate(
        department.hospital,
        { $pull: { departments: id } }
    );

    await Department.findByIdAndDelete(id);

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Department deleted successfully"));
});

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

// Add doctor to department
const addDoctorToDepartment = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { doctorId } = req.body;

    if (!doctorId) {
        throw new ApiError(400, "Doctor ID is required");
    }

    // Check if doctor exists
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
        throw new ApiError(404, "Doctor not found");
    }

    // Add doctor to department
    const department = await Department
        .findByIdAndUpdate(
            id,
            { $addToSet: { doctors: doctorId } }, // $addToSet prevents duplicates
            { new: true }
        )
        .populate("doctors", "name qualifications experienceInYear");

    if (!department) {
        throw new ApiError(404, "Department not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, department, "Doctor added to department successfully"));
});

// Remove doctor from department
const removeDoctorFromDepartment = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { doctorId } = req.body;

    if (!doctorId) {
        throw new ApiError(400, "Doctor ID is required");
    }

    const department = await Department
        .findByIdAndUpdate(
            id,
            { $pull: { doctors: doctorId } }, // $pull removes the doctor
            { new: true }
        )
        .populate("doctors", "name qualifications experienceInYear");

    if (!department) {
        throw new ApiError(404, "Department not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, department, "Doctor removed from department successfully"));
});


// Get all doctors in a department
const getDoctorsInDepartment = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const department = await Department
        .findById(id)
        .populate("doctors", "name qualifications experienceInYear avatar salary worksInHospitals");

    if (!department) {
        throw new ApiError(404, "Department not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, department.doctors, "Doctors in department fetched successfully"));
});


// Set head of department
const setHeadOfDepartment = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { doctorId } = req.body;

    if (!doctorId) {
        throw new ApiError(400, "Doctor ID is required");
    }

    // Check if doctor exists
    const doctor = await Doctor.findById(doctorId);
    if (!doctor) {
        throw new ApiError(404, "Doctor not found");
    }

    // Check if department exists
    const department = await Department.findById(id);
    if (!department) {
        throw new ApiError(404, "Department not found");
    }

    // Optionally, add the doctor to the department if not already there
    if (!department.doctors.includes(doctorId)) {
        department.doctors.push(doctorId);
    }

    // Set as head of department
    department.headOfDepartment = doctorId;
    await department.save();

    const updatedDepartment = await Department
        .findById(id)
        .populate("headOfDepartment", "name qualifications experienceInYear avatar")
        .populate("doctors", "name qualifications experienceInYear");

    return res
        .status(200)
        .json(new ApiResponse(200, updatedDepartment, "Head of department set successfully"));
});

// Get department statistics
const getDepartmentStatistics = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const department = await Department
        .findById(id)
        .populate("doctors")
        .populate("hospital")
        .populate("headOfDepartment")

    if (!department) {
        throw new ApiError(404, "Department not found");
    }

    const statistics = {
        departmentName: department.name,
        specialization: department.specialization,
        totalDoctors: department.doctors.length,
         hospital: department.hospital ? {  // ✅ Add this
        _id: department.hospital._id,
        name: department.hospital.name,
        address: department.hospital.address,
        City: department.hospital.City
    } : null,
        numberOfBeds: department.numberOfBeds,
        isActive: department.isActive,
        headOfDepartment: department.headOfDepartment ? {
            name: department.headOfDepartment.name,
            qualifications: department.headOfDepartment.qualifications
        } : null,
        facilities: department.facilities,
        operatingHours: department.operatingHours
    };

    return res
        .status(200)
        .json(new ApiResponse(200, statistics, "Department statistics fetched successfully"));
});

// Toggle department active status
const toggleDepartmentStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const department = await Department.findById(id);
    if (!department) {
        throw new ApiError(404, "Department not found");
    }

    department.isActive = !department.isActive;
    await department.save();

    return res
        .status(200)
        .json(new ApiResponse(200, department, `Department ${department.isActive ? 'activated' : 'deactivated'} successfully`));
});

// Get all specializations (unique list)

export {
    createDepartment,
    getDepartmentsByHospital,
    getAllDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment,
    addDoctorToDepartment,
    removeDoctorFromDepartment,
    getDoctorsInDepartment,
    setHeadOfDepartment,
    getDepartmentStatistics,
    toggleDepartmentStatus,
};

