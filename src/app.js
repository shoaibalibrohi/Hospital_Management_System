import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import { errorHandler } from "./middlewares/error.middleware.js"

const app = express()

app.use(cors({
    origin: process.env.CORS_ORIGIN,
    credentials: true,
}))

app.use(express.json({limit: "16kb"}))
app.use(express.urlencoded({extended: true, limit: "16kb"}))
app.use(express.static("public"))


app.use(cookieParser())


import doctorRoutes from './routes/doctor.routes.js'
import hospitalRoutes from './routes/hospital.routes.js'
import patientRoutes from './routes/patient.routes.js'
import medicalRecordRoutes from './routes/medical_record.routes.js'
import userRoutes from './routes/user.routes.js'
import appointmentRoutes from './routes/appointment_system.routes.js'
import departmentRoutes from './routes/department.routes.js'
import billingRoutes from './routes/billing.routes.js'


app.use("/api/v1/doctor", doctorRoutes)
app.use("/api/v1/hospital", hospitalRoutes)
app.use("/api/v1/patient", patientRoutes)
app.use("/api/v1/medical-record", medicalRecordRoutes)
app.use("/api/v1/user", userRoutes)
app.use("/api/v1/appointment", appointmentRoutes)
app.use("/api/v1/department", departmentRoutes)
app.use("/api/v1/billing", billingRoutes)

// Error handling middleware (must be last)
app.use(errorHandler)

export {app}