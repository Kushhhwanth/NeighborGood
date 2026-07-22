import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
    },

    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: 8,
      select: false,
    },

    phone: {
      type: String,
      required: true,
    },

    role: {
      type: String,
      enum: ["donor", "receiver", "admin"],
      required: [true, "Role is required"],
    },

    // NEW: Proof document (image/pdf)
    proofDocument: {
      type: String, // Cloudinary URL
      required: function () {
        return this.role === "receiver";
      },
    },

    // NEW: Approval status (important)
    verificationStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: function () {
        return this.role === "receiver" ? "pending" : "approved";
      },
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    location: {
      type: {
        type: String,
        enum: ["Point"],
      },
      coordinates: {
        type: [Number], // [lng, lat]
      },
    },

    // Password reset
    passwordResetToken: String,
    passwordResetExpires: Date,
    passwordResetCodeHash: String,
    passwordResetCodeExpires: Date,

    // Login OTP (for donor/receiver sign-in)
    loginOtpCodeHash: String,
    loginOtpCodeExpires: Date,
  },
  {
    timestamps: true,
  }
);


// Hash password before saving
userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;

  this.password = await bcrypt.hash(this.password, 10);
});


// Compare password
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

userSchema.index({ location: "2dsphere" });

export default mongoose.model("User", userSchema);
