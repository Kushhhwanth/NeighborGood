import mongoose from "mongoose";

let reconnectTimer = null;
let connecting = false;

const connectDB = async () => {
  if (connecting) return;
  connecting = true;

  try {
    console.log("Connecting to MongoDB...");

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB Connected");
  } catch (err) {
    console.error("MongoDB Error:", err.message);

    if (!reconnectTimer) {
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connectDB();
      }, 5000);
    }
  } finally {
    connecting = false;
  }
};

mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB disconnected. Retrying connection...");
  connectDB();
});

export default connectDB;
