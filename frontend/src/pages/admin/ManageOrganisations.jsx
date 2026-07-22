import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { Plus, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import DashboardLayout from "../../components/layout/DashboardLayout";
import Spinner from "../../components/shared/Spinner";
import InputField from "../../components/shared/InputField";
import EmptyState from "../../components/shared/EmptyState";
import {
  getAllOrganisations,
  createOrganisation,
  updateOrganisation,
  deleteOrganisation,
  toggleActive,
} from "../../services/organisation.service";

const formatOrgCategory = (category) =>
  String(category || "").toLowerCase() === "ngo"
    ? "NGO"
    : String(category || "").replaceAll("_", " ");

export default function ManageOrganisations() {
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const load = () => {
    setLoading(true);
    getAllOrganisations()
      .then((r) => setOrgs(r.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const onSubmit = async (data) => {
    setSaving(true);
    try {
      await createOrganisation({ ...data, category: "ngo" });
      toast.success("Organisation added");
      setShowForm(false);
      reset();
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete ${name}?`)) return;

    try {
      await deleteOrganisation(id);
      toast.success("Deleted");
      load();
    } catch {
      toast.error("Failed to delete");
    }
  };

  const handleToggle = async (id) => {
    try {
      const res = await toggleActive(id);
      toast.success(res.data?.message || "Updated");
      load();
    } catch {
      toast.error("Failed");
    }
  };

  const handleReview = async (id, status) => {
    try {
      await updateOrganisation(id, { verificationStatus: status });
      toast.success(`Organisation ${status}`);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  return (
    <DashboardLayout>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="page-title">Manage Organisations</h1>
          <p className="page-subtitle">{orgs.length} listed</p>
        </div>
        <button
          onClick={() => {
            setShowForm(true);
            reset({ category: "ngo" });
          }}
          className="btn-primary flex items-center gap-2 text-sm"
        >
          <Plus size={16} /> Add Organisation
        </button>
      </div>

      {showForm && (
        <div className="card mb-6 border-2 border-brand-200">
          <h2 className="font-semibold text-gray-900 mb-4">Add New Organisation</h2>
          <form onSubmit={handleSubmit(onSubmit)}>
            <div className="grid sm:grid-cols-2 gap-x-4">
              <InputField
                label="Name"
                name="name"
                register={register}
                error={errors.name}
                placeholder="Organisation name"
                required
                {...register("name", { required: true })}
              />

              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                <input
                  value="NGO"
                  readOnly
                  className="input-field bg-gray-50 text-gray-700 cursor-not-allowed"
                />
                <input type="hidden" {...register("category", { value: "ngo" })} />
              </div>

              <InputField
                label="Contact Email"
                name="contactEmail"
                type="email"
                register={register}
                error={errors.contactEmail}
                required
                {...register("contactEmail", { required: true })}
              />

              <InputField
                label="Contact Phone"
                name="contactPhone"
                register={register}
                error={errors.contactPhone}
                required
                {...register("contactPhone", { required: true })}
              />

              <div className="mb-4 sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Address *</label>
                <textarea
                  {...register("address", { required: true })}
                  rows={2}
                  className="input-field resize-none"
                  placeholder="Full address"
                />
                {errors.address && <p className="text-xs text-red-500 mt-1">Required</p>}
              </div>

              <div className="mb-4 sm:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                <textarea
                  {...register("description", { required: true })}
                  rows={3}
                  className="input-field resize-none"
                  placeholder="About this organisation"
                />
                {errors.description && <p className="text-xs text-red-500 mt-1">Required</p>}
              </div>
            </div>

            <div className="flex gap-3">
              <button type="submit" disabled={saving} className="btn-primary">
                {saving ? "Saving..." : "Add Organisation"}
              </button>
              <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : orgs.length === 0 ? (
        <EmptyState icon="ORG" title="No organisations yet" message="Add the first organisation" />
      ) : (
        <div className="grid gap-4">
          {orgs.map((org) => (
            <div key={org._id} className={`card ${!org.isActive ? "opacity-60" : ""}`}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h3 className="font-semibold text-gray-900">{org.name}</h3>
                    <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                      {formatOrgCategory(org.category)}
                    </span>
                    {org.verificationStatus === "approved" && (
                      <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Approved</span>
                    )}
                    {org.verificationStatus === "pending" && (
                      <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">Pending</span>
                    )}
                    {org.verificationStatus === "rejected" && (
                      <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">Rejected</span>
                    )}
                    {!org.isActive && (
                      <span className="text-xs bg-red-100 text-red-600 px-2 py-0.5 rounded-full">Inactive</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">{org.address}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{org.contactEmail}</p>
                  {org.proofDocument && (
                    <a
                      href={org.proofDocument}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block mt-1 text-xs text-brand-600 hover:underline"
                    >
                      View Certificate
                    </a>
                  )}
                </div>

                <div className="flex gap-2 flex-shrink-0 items-start">
                  {org.verificationStatus !== "approved" && (
                    <button
                      onClick={() => handleReview(org._id, "approved")}
                      className="px-2 py-1 rounded-md text-xs font-medium bg-green-100 text-green-700 hover:bg-green-200 transition-colors"
                    >
                      Approve
                    </button>
                  )}
                  {org.verificationStatus !== "rejected" && (
                    <button
                      onClick={() => handleReview(org._id, "rejected")}
                      className="px-2 py-1 rounded-md text-xs font-medium bg-red-100 text-red-600 hover:bg-red-200 transition-colors"
                    >
                      Reject
                    </button>
                  )}

                  <button
                    onClick={() => handleToggle(org._id)}
                    className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition-colors"
                    title={org.isActive ? "Deactivate" : "Activate"}
                  >
                    {org.isActive ? (
                      <ToggleRight size={20} className="text-green-500" />
                    ) : (
                      <ToggleLeft size={20} />
                    )}
                  </button>

                  <button
                    onClick={() => handleDelete(org._id, org.name)}
                    className="p-2 rounded-lg hover:bg-red-50 text-red-400 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}
