import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyanHandler.js";
import { User } from "../models/user.models.js";
import jwt from "jsonwebtoken";

// Verify JWT Token

export const verifyJWT = asyncHandler(async (req, res, next) => {
    try {
        const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "");

        if(!token){
            throw new ApiError(401, "Unauthorized request");
    }

    const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

    const user = await User.findById(decodedToken._id).select("-password -refreshToken");

    if(!user){
        throw new ApiError(401, "Invalid access request");
    }

    req.user = user;
    next();

}  catch(error){
    throw new ApiError(401, error?.message || "Invalid access request")
}

})

// Check if user is Admin
export const verifyAdmin = asyncHandler(async (req, res, next) => {
    if (req.user?.role !== "admin") {
        throw new ApiError(403, "Access denied. Admin only.");
    }
    next();
});

export const verifyDoctor = asyncHandler(async (req, res, next) => {
    if (req.user?.role !== "doctor" && req.user?.role !== "admin") {
        throw new ApiError(403, "Access denied. Doctors only.");
    }
    next();
});

export const verifyRoles = (...allowedRoles) => {
    return asyncHandler(async (req, res, next) => {
        if (!req.user) {
            throw new ApiError(401, "Unauthorized");
        }

        if (!allowedRoles.includes(req.user.role)) {
            throw new ApiError(403, `Access denied. Allowed roles: ${allowedRoles.join(', ')}`);
        }

        next();
    });
};
