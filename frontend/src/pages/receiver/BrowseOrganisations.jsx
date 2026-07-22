import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import DashboardLayout from "../../components/layout/DashboardLayout";
import InputField from "../../components/shared/InputField";
import Spinner from "../../components/shared/Spinner";
import { useAuth } from "../../context/AuthContext";
import {
  applyOrganisation,
  getMyOrganisationApplication,
} from "../../services/organisation.service";

export default function BrowseOrganisations() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [certFile, setCertFile] = useState(null);
  const [checkingApplication, setCheckingApplication] = useState(true);
  const [existingApplication, setExistingApplication] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  useEffect(() => {
    reset({
      contactEmail: user?.email || "",
      contactPhone: user?.phone || "",
      category: "ngo",
    });
  }, [user, reset]);

  useEffect(() => {
    const checkApplication = async () => {
      try {
        const res = await getMyOrganisationApplication();
        const application = res.data?.application || null;
        setExistingApplication(application);

        if (application?.verificationStatus === "approved") {
          toast.success("Your organisation is already approved");
          navigate("/receiver/dashboard", { replace: true });
        }
      } catch {
        setExistingApplication(null);
      } finally {
        setCheckingApplication(false);
      }
    };

    checkApplication();
  }, [navigate]);

  const onApply = async (data) => {
    if (!certFile) {
      toast.error("Please upload NGO certificate (image or PDF)");
      return;
    }

    setSaving(true);
    try {
      const payload = new FormData();
      payload.append("name", String(data.name || "").trim());
      payload.append("description", String(data.description || "").trim());
      payload.append("category", "ngo");
      payload.append("contactEmail", String(data.contactEmail || "").trim().toLowerCase());
      payload.append("contactPhone", String(data.contactPhone || "").trim());
      payload.append("address", String(data.address || "").trim());
      payload.append("proof", certFile);

      const res = await applyOrganisation(payload);
      toast.success(
        res.data?.message || "Application submitted and pending admin approval"
      );
      setCertFile(null);
      reset({
        contactEmail: user?.email || "",
        contactPhone: user?.phone || "",
        category: "ngo",
      });
    } catch (err) {
      toast.error(err.message || err.response?.data?.message || "Failed to submit application");
    } finally {
      setSaving(false);
    }
  };

  if (checkingApplication) {
    return (
      <DashboardLayout>
        <Spinner />
      </DashboardLayout>
    );
  }

  if (existingApplication?.verificationStatus === "approved") {
    return (
      <DashboardLayout>
        <Spinner />
      </DashboardLayout>
    );
  }

  if (existingApplication?.verificationStatus === "pending") {
    return (
      <DashboardLayout>
        <div className="card border border-yellow-200 bg-yellow-50">
          <h1 className="text-xl font-semibold text-yellow-800 mb-2">
            Organisation Application Pending
          </h1>
          <p className="text-sm text-yellow-700 mb-4">
            You have already applied as an organisation. Please wait for admin approval.
          </p>
          <Link to="/receiver/dashboard" className="btn-secondary text-sm inline-block">
            Go to Dashboard
          </Link>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="mb-4">
        <h1 className="page-title">Apply as Organisation</h1>
        <p className="page-subtitle">Submit your NGO details for admin approval</p>
      </div>

      <div className="card mb-5 border-2 border-brand-200">
        <h2 className="font-semibold text-gray-900 mb-4">Organisation Application</h2>
        <form onSubmit={handleSubmit(onApply)}>
          <div className="grid sm:grid-cols-2 gap-x-4">
            <InputField
              label="Organisation Name"
              name="name"
              register={register}
              error={errors.name}
              placeholder="Your organisation name"
              required
              {...register("name", { required: "Name is required" })}
            />

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Category <span className="text-red-500">*</span>
              </label>
              <input className="input-field" value="NGO" readOnly />
              <input type="hidden" {...register("category", { value: "ngo" })} />
            </div>

            <InputField
              label="Contact Email"
              name="contactEmail"
              type="email"
              register={register}
              error={errors.contactEmail}
              placeholder="org@example.com"
              required
              {...register("contactEmail", {
                required: "Contact email is required",
                pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email" },
              })}
            />

            <InputField
              label="Contact Phone"
              name="contactPhone"
              register={register}
              error={errors.contactPhone}
              placeholder="Phone number"
              required
              {...register("contactPhone", { required: "Contact phone is required" })}
            />

            <div className="mb-4 sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={2}
                className="input-field resize-none"
                placeholder="Full address"
                {...register("address", { required: "Address is required" })}
              />
              {errors.address && (
                <p className="mt-1 text-xs text-red-500">{errors.address.message}</p>
              )}
            </div>

            <div className="mb-4 sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                NGO Certificate (image or PDF) <span className="text-red-500">*</span>
              </label>
              <div
                className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                  certFile
                    ? "border-brand-400 bg-brand-50"
                    : "border-gray-300 hover:border-brand-400"
                }`}
              >
                <input
                  type="file"
                  id="org-proof"
                  accept=".jpg,.jpeg,.png,.webp,.pdf"
                  className="hidden"
                  onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                />
                <label htmlFor="org-proof" className="cursor-pointer">
                  {certFile ? (
                    <>
                      <p className="text-brand-600 font-medium text-sm">Selected: {certFile.name}</p>
                      <p className="text-xs text-gray-500 mt-1">Click to change</p>
                    </>
                  ) : (
                    <>
                      <p className="text-sm text-gray-600 font-medium">Upload certificate</p>
                      <p className="text-xs text-gray-400 mt-1">JPG, PNG, WEBP or PDF (max 5MB)</p>
                    </>
                  )}
                </label>
              </div>
            </div>

            <div className="mb-4 sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                className="input-field resize-none"
                placeholder="Tell us about your organisation"
                {...register("description", { required: "Description is required" })}
              />
              {errors.description && (
                <p className="mt-1 text-xs text-red-500">{errors.description.message}</p>
              )}
            </div>
          </div>

          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? "Submitting..." : "Submit application"}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
