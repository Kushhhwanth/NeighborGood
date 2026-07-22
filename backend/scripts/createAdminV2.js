import mongoose from "mongoose";
import dotenv from "dotenv";
import User from "../models/User.js";

dotenv.config();

await mongoose.connect(process.env.MONGO_URI);

const ADMIN_EMAIL = "admin@neighborgood.com";
const ADMIN_PASSWORD = "admin@neigh12";

const existing = await User.findOne({ email: ADMIN_EMAIL }).select("+password");

if (existing) {
  existing.name = "NeighborGood Admin";
  existing.role = "admin";
  existing.verificationStatus = "approved";
  existing.password = ADMIN_PASSWORD;
  await existing.save();
  console.log("Admin updated - email: admin@neighborgood.com  password: admin@neigh12");
} else {
  await User.create({
    name: "NeighborGood Admin",
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD,
    role: "admin",
    verificationStatus: "approved",
  });
  console.log("Admin created - email: admin@neighborgood.com  password: admin@neigh12");
}

await mongoose.disconnect();
process.exit(0);
