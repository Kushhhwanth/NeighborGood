import mongoose from "mongoose";
import dotenv from "dotenv";
import Donation from "../models/donations.js";
import Organisation from "../models/Organisation.js";

dotenv.config();

await mongoose.connect(process.env.MONGO_URI);

await Donation.collection.createIndex({ location: "2dsphere" });
await Organisation.collection.createIndex({ location: "2dsphere" });

console.log("Indexes created");
process.exit();