import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import DashboardLayout from "../../components/layout/DashboardLayout";
import InputField from "../../components/shared/InputField";
import { postDonation } from "../../services/donation.service";
import { CATEGORIES, PACKAGING_TYPES } from "../../utils/constants";

const DESIRED_ACCURACY_METERS = 50;
const MAX_ACCURATE_ATTEMPTS = 8;

export default function PostDonation() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [category, setCategory] = useState("food");
  const [images, setImages] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [coords, setCoords] = useState(null); // [lng, lat]
  const [, setAccuracy] = useState(null);
  const [latInput, setLatInput] = useState("");
  const [lngInput, setLngInput] = useState("");
  const [locLoading, setLocLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const isFood = category === "food";

  const handleImages = (e) => {
    const files = Array.from(e.target.files).slice(0, 3);
    setImages(files);
    setPreviews(files.map((f) => URL.createObjectURL(f)));
  };

  const detectPosition = (options) =>
    new Promise((resolve, reject) => {
      navigator.geolocation.getCurrentPosition(resolve, reject, options);
    });

  const getBestPosition = async () => {
    let bestPos = null;
    let lastErr = null;

    for (let attempt = 0; attempt < MAX_ACCURATE_ATTEMPTS; attempt += 1) {
      try {
        const pos = await detectPosition({
          enableHighAccuracy: true,
          timeout: 12000,
          maximumAge: 0,
        });

        if (!bestPos || pos.coords.accuracy < bestPos.coords.accuracy) {
          bestPos = pos;
        }

        if (Number(bestPos.coords.accuracy || Infinity) <= DESIRED_ACCURACY_METERS) {
          break;
        }
      } catch (err) {
        lastErr = err;

        // Permission denied is terminal; retrying won't help.
        if (err.code === err.PERMISSION_DENIED) {
          throw err;
        }
      }
    }

    if (bestPos) return bestPos;

    // Last resort: lower-accuracy network location.
    try {
      return await detectPosition({
        enableHighAccuracy: false,
        timeout: 20000,
        maximumAge: 600000,
      });
    } catch (fallbackErr) {
      throw lastErr || fallbackErr;
    }
  };

  const geoErrorMessage = (err) => {
    if (!err || typeof err.code === "undefined") {
      return "Could not detect location. Please try again.";
    }

    if (err.code === err.PERMISSION_DENIED) {
      return "Location permission denied. Enable it in browser site settings.";
    }

    if (err.code === err.POSITION_UNAVAILABLE) {
      return "Location unavailable. Turn on device location services and retry.";
    }

    if (err.code === err.TIMEOUT) {
      return "Location request timed out. Try again in an open area or with better network.";
    }

    return "Could not detect location. Please try again.";
  };

  const setDetectedCoords = (longitude, latitude, detectedAccuracy) => {
    const lng = Number(longitude);
    const lat = Number(latitude);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

    setCoords([lng, lat]);
    setLatInput(String(lat));
    setLngInput(String(lng));
    setAccuracy(Number(detectedAccuracy || 0));
  };

  const onLatChange = (value) => {
    setLatInput(value);
    setAccuracy(null);

    const lat = Number(value);
    const lng = Number(lngInput);

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      setCoords([lng, lat]);
    }
  };

  const onLngChange = (value) => {
    setLngInput(value);
    setAccuracy(null);

    const lng = Number(value);
    const lat = Number(latInput);

    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      setCoords([lng, lat]);
    }
  };

  const getLocation = async () => {
    const isSecureLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "[::1]";

    if (!window.isSecureContext && !isSecureLocalhost) {
      toast.error("Location works only on HTTPS (or localhost).");
      return;
    }

    if (!navigator.geolocation) {
      toast.error("Geolocation not supported by this browser.");
      return;
    }

    setLocLoading(true);
    try {
      const pos = await getBestPosition();

      setDetectedCoords(
        pos.coords.longitude,
        pos.coords.latitude,
        pos.coords.accuracy
      );

      const detectedAccuracy = Number(pos.coords.accuracy || 0);
      if (detectedAccuracy <= DESIRED_ACCURACY_METERS) {
        toast.success(`Location detected with +/-${Math.round(detectedAccuracy)}m accuracy.`);
      } else {
        toast(
          `Location detected with +/-${Math.round(detectedAccuracy)}m accuracy. Re-detect outdoors for better precision if needed.`
        );
      }
    } catch (err) {
      toast.error(geoErrorMessage(err));
    } finally {
      setLocLoading(false);
    }
  };

  const onSubmit = async (data) => {
    const lng = Number(lngInput || coords?.[0]);
    const lat = Number(latInput || coords?.[1]);

    if (images.length === 0) {
      toast.error("Please upload at least one photo");
      return;
    }

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      toast.error("Please detect your location first");
      return;
    }

    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      toast.error("Invalid coordinates. Please detect location again.");
      return;
    }

    const formData = new FormData();
    formData.append("category", category);
    formData.append("title", data.title);
    formData.append("description", data.description || "");
    formData.append("coordinates", JSON.stringify([lng, lat]));

    if (isFood) {
      formData.append("packagingType", data.packagingType);
      formData.append("serves", data.serves);
    } else {
      formData.append("quantity", data.quantity);
      formData.append("unit", data.unit);
    }

    images.forEach((img) => formData.append("images", img));

    setLoading(true);
    try {
      await postDonation(formData);
      toast.success("Donation posted! Nearby receivers have been notified.");
      navigate("/donor/donations");
    } catch (err) {
      toast.error(err.message || err.response?.data?.message || "Failed to post donation");
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout>
      <h1 className="page-title">Post a Donation</h1>
      <p className="page-subtitle">Fill in what you'd like to donate</p>

      <div className="max-w-2xl space-y-5">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Category</h2>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat.value}
                type="button"
                onClick={() => setCategory(cat.value)}
                className={`flex flex-col items-center gap-1 p-3 rounded-xl border-2 text-xs font-medium transition-all ${
                  category === cat.value
                    ? "border-brand-500 bg-brand-50 text-brand-700"
                    : "border-gray-200 text-gray-600 hover:border-gray-300"
                }`}
              >
                <span className="text-xl">{cat.icon}</span>
                {cat.label.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Details</h2>
          <InputField
            label="Title"
            name="title"
            register={register}
            error={errors.title}
            placeholder="Provide the name of the Item."
            required
            {...register("title", { required: "Title is required" })}
          />

          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea
              {...register("description")}
              rows={3}
              placeholder="Any additional details..."
              className="input-field resize-none"
            />
          </div>

          {isFood ? (
            <div className="grid grid-cols-2 gap-4">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Packaging Type <span className="text-red-500">*</span>
                </label>
                <select
                  {...register("packagingType", { required: isFood })}
                  className="input-field"
                >
                  <option value="">Select type</option>
                  {PACKAGING_TYPES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label} ({p.hours}h expiry)
                    </option>
                  ))}
                </select>
                {errors.packagingType && <p className="text-xs text-red-500 mt-1">Required</p>}
              </div>
              <InputField
                label="Serves (people)"
                name="serves"
                type="number"
                register={register}
                error={errors.serves}
                placeholder="e.g. 50"
                required
                {...register("serves", { required: isFood, min: 1 })}
              />
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <InputField
                label="Quantity"
                name="quantity"
                type="number"
                register={register}
                error={errors.quantity}
                placeholder="e.g. 10"
                required
                {...register("quantity", { required: !isFood })}
              />
              <InputField
                label="Unit"
                name="unit"
                register={register}
                error={errors.unit}
                placeholder="pieces, kg, bags..."
                required
                {...register("unit", { required: !isFood })}
              />
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">
            Photos <span className="text-red-500">*</span>
          </h2>
          <input
            type="file"
            id="imgs"
            multiple
            accept="image/*"
            className="hidden"
            onChange={handleImages}
          />
          <label
            htmlFor="imgs"
            className="flex items-center gap-3 border-2 border-dashed border-gray-300 rounded-lg p-4 cursor-pointer hover:border-brand-400 transition-colors"
          >
            <span className="text-2xl"></span>
            <div>
              <p className="text-sm font-medium text-gray-700">Click to upload images</p>
              <p className="text-xs text-gray-400">At least 1 required, max 3. JPG, PNG, WEBP - max 5MB each</p>
            </div>
          </label>
          {previews.length > 0 && (
            <div className="flex gap-2 mt-3">
              {previews.map((p, i) => (
                <img key={i} src={p} alt="" className="w-20 h-20 rounded-lg object-cover border" />
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">
            Pickup Location <span className="text-red-500">*</span>
          </h2>
          <button
            type="button"
            onClick={getLocation}
            disabled={locLoading}
            className={`btn-secondary w-full flex items-center justify-center gap-2 ${
              coords ? "border-brand-400 text-brand-600" : ""
            }`}
          >
            {locLoading ? "Detecting..." : coords ? "Location Detected" : "Detect My Location"}
          </button>

          {coords && (
            <div className="mt-3 space-y-2">
              <p className="text-xs text-green-600 text-center">
                Coordinates captured - {coords[1].toFixed(6)}, {coords[0].toFixed(6)}
              </p>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  value={latInput}
                  onChange={(e) => onLatChange(e.target.value)}
                  className="input-field text-sm"
                  placeholder="Latitude"
                />
                <input
                  type="number"
                  step="any"
                  value={lngInput}
                  onChange={(e) => onLngChange(e.target.value)}
                  className="input-field text-sm"
                  placeholder="Longitude"
                />
              </div>

              <p className="text-[11px] text-gray-500 text-center"></p>
            </div>
          )}
        </div>

        <button
          onClick={handleSubmit(onSubmit)}
          disabled={
            loading ||
            !coords ||
            images.length === 0
          }
          className="btn-primary w-full"
        >
          {loading ? "Posting..." : "Post Donation"}
        </button>
      </div>
    </DashboardLayout>
  );
}
