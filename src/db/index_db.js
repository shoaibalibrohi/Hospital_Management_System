import mongoose from 'mongoose'
import { DB_NAME } from '../constant.js'
import dotenv from 'dotenv'

dotenv.config({
    path: './.env'
})

const connectDB = async () => {
    try {
        console.log("Mongo URI from env:", process.env.MONGODB_URI)
      const connectionInstance =  await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`)
      console.log("MONGODB_NAME", DB_NAME)
      console.log(`Database Name and URI: ${process.env.MONGODB_URI}/${DB_NAME}`)

      
      console.log(`\n MongoDB connected !! DB HOST: ${connectionInstance.connection.host}`)
      
    } catch (error) {
        console.log("MONGODB connection Failed", error)
        process.exit(1)
        
    }
}

export default connectDB