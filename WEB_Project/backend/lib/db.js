import mongoose from "mongoose";

export const connectDB = async () => {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI);
      console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
      console.error("Error connecting to MongoDB:", error);
      process.exit(1); // it is failure 0 means success and 1 means failure
    }
}