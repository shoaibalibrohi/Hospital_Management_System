import { asyncHandler } from "../utils/asyanHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { appointmentSystem } from "../models/appointment_system.models.js";
import { Patient } from "../models/patient.models.js";
import { Doctor } from "../models/doctor.models.js";
import { Department } from "../models/department.models.js";
import { Hospital } from "../models/hospital.models.js";

// Create a new appointment
const createAppointment = asyncHandler(async (req, res) => {
    console.log("Request Body:", req.body);
    const {
        patient,
        doctor,
        department,
        hospital,
        date,
        time,
        reason,
        appointmentType,
        status
    } = req.body;

    // Validate required fields
    if (!patient || !doctor || !department || !hospital || !date || !time) {
        throw new ApiError(400, "Patient, doctor, department, hospital, date, and time are required");
    }

    // Check if patient exists
    const patientExists = await Patient.findById(patient);
    if (!patientExists) {
        throw new ApiError(404, "Patient not found");
    }

    // Check if doctor exists
    const doctorExists = await Doctor.findById(doctor);
    if (!doctorExists) {
        throw new ApiError(404, "Doctor not found");
    }

    // Check if department exists
    const departmentExists = await Department.findById(department);
    if (!departmentExists) {
        throw new ApiError(404, "Department not found");
    }

    // Check if hospital exists
    const hospitalExists = await Hospital.findById(hospital);
    if (!hospitalExists) {
        throw new ApiError(404, "Hospital not found");
    }

    // Verify doctor belongs to the department
    if (doctorExists.department.toString() !== department) {
        throw new ApiError(400, "Doctor does not belong to the selected department");
    }

    // Verify department belongs to the hospital
    if (departmentExists.hospital.toString() !== hospital) {
        throw new ApiError(400, "Department does not belong to the selected hospital");
    }

    // Check if the appointment slot is already taken
    const existingAppointment = await appointmentSystem.findOne({
        doctor,
        date: new Date(date),
        time,
        status: { $nin: ['cancelled'] } // Exclude cancelled appointments
    });

    if (existingAppointment) {
        throw new ApiError(400, "This time slot is already booked for the doctor");
    }

    // Create appointment
    const appointment = await appointmentSystem.create({
        patient,
        doctor,
        department,
        hospital,
        date: new Date(date),
        time,
        reason,
        appointmentType: appointmentType || 'consultation',
        status: status || 'pending'
    });

    // Populate the appointment with patient and doctor details
    const populatedAppointment = await appointmentSystem
        .findById(appointment._id)
        .populate("patient", "name age bloodGroup gender diagonsedWith")
        .populate("doctor", "name qualifications specialization")
        .populate("department", "name specialization")
        .populate("hospital", "name address City");

    return res
        .status(201)
        .json(new ApiResponse(201, populatedAppointment, "Appointment created successfully"));
});

// Get all appointments
const getAllAppointments = asyncHandler(async (req, res) => {
    const { department, hospital, doctor, patient, status, date } = req.query;

    const filter = {};
    if (department) filter.department = department;
    if (hospital) filter.hospital = hospital;
    if (doctor) filter.doctor = doctor;
    if (patient) filter.patient = patient;
    if (status) filter.status = status;
    if (date) filter.date = new Date(date);

    const appointments = await appointmentSystem
        .find(filter)
        .populate("patient", "name age bloodGroup gender diagonsedWith address")
        .populate("doctor", "name qualifications specialization")
        .populate("department", "name specialization")
        .populate("hospital", "name address City")
        .sort({ date: 1, time: 1 }); // Sort by date and time

    return res
        .status(200)
        .json(new ApiResponse(200, appointments, "Appointments fetched successfully"));
});

// Get appointment by ID
const getAppointmentById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const appointment = await appointmentSystem
        .findById(id)
        .populate("patient", "name age bloodGroup gender diagonsedWith address")
        .populate("doctor", "name qualifications experienceInYear worksInHospitals");

    if (!appointment) {
        throw new ApiError(404, "Appointment not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, appointment, "Appointment fetched successfully"));
});

// Update appointment
const updateAppointment = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { patient, doctor, date, time, status } = req.body;

    // If updating doctor, date, or time, check for conflicts
    if (doctor || date || time) {
        const appointmentToUpdate = await appointmentSystem.findById(id);
        if (!appointmentToUpdate) {
            throw new ApiError(404, "Appointment not found");
        }

        const checkDoctor = doctor || appointmentToUpdate.doctor;
        const checkDate = date ? new Date(date) : appointmentToUpdate.date;
        const checkTime = time || appointmentToUpdate.time;

        // Check if the new slot is already taken by another appointment
        const conflictingAppointment = await appointmentSystem.findOne({
            _id: { $ne: id }, // Exclude current appointment
            doctor: checkDoctor,
            date: checkDate,
            time: checkTime,
            status: { $nin: ['cancelled'] }
        });

        if (conflictingAppointment) {
            throw new ApiError(400, "This time slot is already booked for the doctor");
        }
    }

    const updateData = {};
    if (patient) updateData.patient = patient;
    if (doctor) updateData.doctor = doctor;
    if (date) updateData.date = new Date(date);
    if (time) updateData.time = time;
    if (status) updateData.status = status;

    const appointment = await appointmentSystem
        .findByIdAndUpdate(
            id,
            { $set: updateData },
            { new: true, runValidators: true }
        )
        .populate("patient", "name age bloodGroup gender diagonsedWith")
        .populate("doctor", "name qualifications experienceInYear");

    if (!appointment) {
        throw new ApiError(404, "Appointment not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, appointment, "Appointment updated successfully"));
});

// Delete appointment
const deleteAppointment = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const appointment = await appointmentSystem.findByIdAndDelete(id);

    if (!appointment) {
        throw new ApiError(404, "Appointment not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, {}, "Appointment deleted successfully"));
});

// Get appointments by patient ID
const getAppointmentsByPatient = asyncHandler(async (req, res) => {
    const { patientId } = req.params;

    const appointments = await appointmentSystem
        .find({ patient: patientId })
        .populate("doctor", "name qualifications experienceInYear worksInHospitals")
        .sort({ date: 1, time: 1 });

    return res
        .status(200)
        .json(new ApiResponse(200, appointments, "Patient appointments fetched successfully"));
});

// Get appointments by doctor ID
const getAppointmentsByDoctor = asyncHandler(async (req, res) => {
    const { doctorId } = req.params;

    const appointments = await appointmentSystem
        .find({ doctor: doctorId })
        .populate("patient", "name age bloodGroup gender diagonsedWith address")
        .sort({ date: 1, time: 1 });

    return res
        .status(200)
        .json(new ApiResponse(200, appointments, "Doctor appointments fetched successfully"));
});

// Get appointments by status
const getAppointmentsByStatus = asyncHandler(async (req, res) => {
    const { status } = req.params;

    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
        throw new ApiError(400, "Invalid status. Must be one of: pending, confirmed, completed, cancelled");
    }

    const appointments = await appointmentSystem
        .find({ status })
        .populate("patient", "name age bloodGroup gender diagonsedWith")
        .populate("doctor", "name qualifications experienceInYear")
        .sort({ date: 1, time: 1 });

    return res
        .status(200)
        .json(new ApiResponse(200, appointments, `${status} appointments fetched successfully`));
});

// Update appointment status
const updateAppointmentStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!status || !validStatuses.includes(status)) {
        throw new ApiError(400, "Invalid status. Must be one of: pending, confirmed, completed, cancelled");
    }

    const appointment = await appointmentSystem
        .findByIdAndUpdate(
            id,
            { $set: { status } },
            { new: true, runValidators: true }
        )
        .populate("patient", "name age bloodGroup gender")
        .populate("doctor", "name qualifications");

    if (!appointment) {
        throw new ApiError(404, "Appointment not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, appointment, `Appointment status updated to ${status}`));
});

// Get appointments by date range
const getAppointmentsByDateRange = asyncHandler(async (req, res) => {
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
        throw new ApiError(400, "Start date and end date are required");
    }

    const appointments = await appointmentSystem
        .find({
            date: {
                $gte: new Date(startDate),
                $lte: new Date(endDate)
            }
        })
        .populate("patient", "name age bloodGroup gender diagonsedWith")
        .populate("doctor", "name qualifications experienceInYear")
        .sort({ date: 1, time: 1 });

    return res
        .status(200)
        .json(new ApiResponse(200, appointments, "Appointments fetched successfully"));
});

// Cancel appointment
const cancelAppointment = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const appointment = await appointmentSystem
        .findByIdAndUpdate(
            id,
            { $set: { status: 'cancelled' } },
            { new: true, runValidators: true }
        )
        .populate("patient", "name age bloodGroup gender")
        .populate("doctor", "name qualifications");

    if (!appointment) {
        throw new ApiError(404, "Appointment not found");
    }

    return res
        .status(200)
        .json(new ApiResponse(200, appointment, "Appointment cancelled successfully"));
});

export {
    createAppointment,
    getAllAppointments,
    getAppointmentById,
    updateAppointment,
    deleteAppointment,
    getAppointmentsByPatient,
    getAppointmentsByDoctor,
    getAppointmentsByStatus,
    updateAppointmentStatus,
    getAppointmentsByDateRange,
    cancelAppointment
};