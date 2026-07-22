import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";
import User from "../models/User.js";

dotenv.config();

await mongoose.connect(process.env.MONGO_URI);

const existing = await User.findOne({
  email: "admin@neighborgood.com",
});

if (existing) {
  console.log("Admin already exists");
  process.exit();
}

await User.create({
  name: "NeighborGood Admin",
  email: "admin@neighborgood.com",
  password: await bcrypt.hash("admin@neigh12", 10),
  role: "admin",
  verificationStatus: "approved",
});

console.log(
  "Admin created — email: admin@neighborgood.com  password: admin@neigh12"
);

await mongoose.disconnect();
process.exit(0);