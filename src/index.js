import dotenv from "dotenv"

dotenv.config({
    path: "./.env"
})

// console.log("Environment check:");
// console.log("PORT:", process.env.PORT);
// console.log("ACCESS_TOKEN_EXPIRY:", process.env.ACCESS_TOKEN_EXPIRY);
// console.log("REFRESH_TOKEN_EXPIRY:", process.env.REFRESH_TOKEN_EXPIRY);
// console.log("ACCESS_TOKEN_SECRET:", process.env.ACCESS_TOKEN_SECRET);
// console.log("REFRESH_TOKEN_SECRET:", process.env.REFRESH_TOKEN_SECRET);
// console.log("CORS_ORIGIN:", process.env.CORS_ORIGIN);
// console.log("MONGODB_URI:", process.env.MONGODB_URI);

import connectDB from "./db/index_db.js"
import {app} from "./app.js"

connectDB()
.then(() => {
    app.listen(process.env.PORT || 8000, () => {
        console.log(`Server is running on port: ${process.env.PORT}`)
    })
})
.catch((error) => {
    console.log("MONGODB connection Failed", error)
})
