import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import InputField from "../../components/shared/InputField";
import { useAuth } from "../../context/AuthContext";
import { getMyProfile, updateMyProfile } from "../../services/user.service";

const ROLE_LABEL = {
  donor: "Donor",
  receiver: "Receiver",
};

export default function UserProfile() {
  const { user, role, updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const isReceiver = role === "receiver";

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    defaultValues: {
      name: "",
      email: "",
      phone: "",
    },
  });

  useEffect(() => {
    let mounted = true;

    const fallback = {
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone || "",
    };

    reset(fallback);

    getMyProfile()
      .then((res) => {
        if (!mounted) return;
        const profile = res.data?.user || res.data || {};
        reset({
          name: profile?.name || fallback.name,
          email: profile?.email || fallback.email,
          phone: profile?.phone || fallback.phone,
        });
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [reset, user?.name, user?.email, user?.phone]);

  const onSubmit = async (data) => {
    if (isReceiver) {
      toast.error("Receiver details are view-only");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: String(data.name || "").trim(),
        email: String(data.email || "")
          .trim()
          .toLowerCase(),
        phone: String(data.phone || "").trim(),
      };

      const res = await updateMyProfile(payload);
      const updatedUser = res.data?.user;

      if (updatedUser) {
        updateUser(updatedUser);
        reset({
          name: updatedUser.name || "",
          email: updatedUser.email || "",
          phone: updatedUser.phone || "",
        });
      }

      toast.success(res.data?.message || "Profile updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  if (role === "admin") {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (role !== "donor" && role !== "receiver") {
    return <Navigate to="/login" replace />;
  }

  return (
    <DashboardLayout>
      <h1 className="page-title">My Profile</h1>
      <p className="page-subtitle">
        {isReceiver ? "View your account details" : "Update your account details"}
      </p>

      {loading ? (
        <Spinner />
      ) : (
        <div className="card max-w-2xl">
          {isReceiver && (
            <div className="mb-4 rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
              Receiver accounts cannot change profile details.
            </div>
          )}
          <form onSubmit={handleSubmit(onSubmit)}>
            <InputField
              label="Name"
              name="name"
              register={register}
              error={errors.name}
              placeholder="Your full name"
              required
              disabled={isReceiver}
              {...register("name", {
                required: "Name is required",
                minLength: { value: 2, message: "Name must be at least 2 characters" },
                maxLength: { value: 60, message: "Name cannot exceed 60 characters" },
              })}
            />

            <InputField
              label="Email"
              name="email"
              type="email"
              register={register}
              error={errors.email}
              placeholder="you@example.com"
              required
              disabled={isReceiver}
              {...register("email", {
                required: "Email is required",
                pattern: {
                  value: /^\S+@\S+\.\S+$/,
                  message: "Enter a valid email address",
                },
              })}
            />

            <InputField
              label="Phone"
              name="phone"
              register={register}
              error={errors.phone}
              placeholder="10-digit number"
              required
              disabled={isReceiver}
              {...register("phone", {
                required: "Phone number is required",
                pattern: {
                  value: /^[6-9]\d{9}$/,
                  message: "Enter a valid 10-digit Indian phone number",
                },
              })}
            />

            <div className="mb-5">
              <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
              <input
                value={ROLE_LABEL[role] || "User"}
                readOnly
                className="input-field bg-gray-50 text-gray-600 cursor-not-allowed"
              />
            </div>

            {!isReceiver && (
              <button type="submit" disabled={saving || !isDirty} className="btn-primary">
                {saving ? "Saving..." : "Save Changes"}
              </button>
            )}
          </form>
        </div>
      )}
    </DashboardLayout>
  );
}
