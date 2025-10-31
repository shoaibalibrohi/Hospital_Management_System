import { asyncHandler } from "../utils/asyanHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { MedicalRecord } from "../models/medical_record.models.js";
import { Patient } from "../models/patient.models.js";

const createMedicalRecord = asyncHandler(async (req, res) => {
  const { name, reports, PatientDetail } = req.body;

  if (!name || !reports || !PatientDetail) {
    throw new ApiError(400, "All fields are required");
  }

  const patient = await Patient.findById(PatientDetail);
  if (!patient) {
    throw new ApiError(404, "Patient not found");
  }

  const medicalRecord = await MedicalRecord.create({
    name,
    reports,
    PatientDetail: PatientDetail,
  });

  const populatedRecord = await MedicalRecord.findById(
    medicalRecord._id
  ).populate("PatientDetail", "name age bloodGroup diagonsedWith address");

  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        populatedRecord,
        "Medical record created successfully"
      )
    );
});

const getAllMedicalRecords = asyncHandler(async (req, res) => {
  const medicalRecords = await MedicalRecord.find().populate(
    "PatientDetail",
    "name age bloodGroup diagonsedWith address"
  );

  if (medicalRecords.length === 0) {
    throw new ApiError(404, "Medical records not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        medicalRecords,
        "Medical records fetched successfully"
      )
    );
});

const getMedicalRecordById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!id) {
    throw new ApiError(400, "ID is required");
  }
  const medicalRecord = await MedicalRecord.findById(id).populate(
    "PatientDetail",
    "name age bloodGroup diagonsedWith address"
  );
  if (!medicalRecord) {
    throw new ApiError(404, "Medical record not found");
  }
  return res
    .status(200)
    .json(
      new ApiResponse(200, medicalRecord, "Medical record fetched successfully")
    );
});

const updateMedicalRecord = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!id) {
    throw new ApiError(400, "ID is required");
  }

  const medicalRecord = await MedicalRecord.findByIdAndUpdate(
    id,
    { $set: req.body },
    {
      new: true,
    }
  );

  if (!medicalRecord) {
    throw new ApiError(404, "Medical record not found");
  }

  return res
    .status(200)
    .json(
      new ApiResponse(200, medicalRecord, "Medical record updated successfully")
    );
});

const deleteMedicalRecord = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (!id) {
    throw new ApiError(400, "ID is required");
  }

  const medicalRecord = await MedicalRecord.findByIdAndDelete(id);

  if (!medicalRecord) {
    throw new ApiError(404, "Medical record not found");
  }

  return res
    .status(200)
    .json(new ApiResponse(200, {}, "Medical record deleted successfully"));
});

export {
  createMedicalRecord,
  getAllMedicalRecords,
  getMedicalRecordById,
  updateMedicalRecord,
  deleteMedicalRecord,
};
