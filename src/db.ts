import mongoose from "mongoose";
let connectd = false;

export const connectDB = async () => {
  if (connectd) {
    return;
  } 
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI is not defined in environment variables");
  }
  await mongoose.connect(uri);
  connectd = true;
  console.log("Connected to MongoDB");
}