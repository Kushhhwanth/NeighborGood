import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { registerUser } from "../../services/auth.service";
import InputField from "../../components/shared/InputField";
import authVisual from "../../assets/NG.jpeg";

export default function Register() {
  const navigate = useNavigate();
  const year = new Date().getFullYear();
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState("donor");
  const [certFile, setCertFile] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();

  const phoneValue = watch("phone", "");
  const passwordValue = watch("password", "");
  const phoneDigits = String(phoneValue).replace(/\D/g, "");
  const isPhoneTooLong = phoneDigits.length > 10;
  const needsProof = role === "receiver";

  const passwordChecks = {
    minLength: passwordValue.length >= 8,
    upper: /[A-Z]/.test(passwordValue),
    lower: /[a-z]/.test(passwordValue),
    number: /\d/.test(passwordValue),
    special: /[^A-Za-z0-9]/.test(passwordValue),
  };

  const isPasswordWeak =
    passwordValue.length > 0 && !Object.values(passwordChecks).every(Boolean);

  const onSubmit = async (data) => {
    if (needsProof && !certFile) {
      toast.error("Please upload your NGO certificate");
      return;
    }

    const trimmedName = String(data.name || "").trim();
    const normalizedEmail = String(data.email || "").trim().toLowerCase();
    const normalizedPhone = String(data.phone || "").trim();
    const normalizedPassword = String(data.password || "");

    const payload =
      role === "donor"
        ? {
            name: trimmedName,
            email: normalizedEmail,
            phone: normalizedPhone,
            password: normalizedPassword,
            role,
          }
        : (() => {
            const formData = new FormData();
            formData.append("name", trimmedName);
            formData.append("email", normalizedEmail);
            formData.append("phone", normalizedPhone);
            formData.append("password", normalizedPassword);
            formData.append("role", role);

            if (certFile) formData.append("proof", certFile);
            return formData;
          })();

    setLoading(true);
    try {
      const res = await registerUser(payload);
      toast.success(res.data.message);
      navigate(role === "donor" ? "/login" : "/pending-approval");
    } catch (err) {
      toast.error(err.message || err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  const onInvalid = (formErrors) => {
    const message =
      formErrors.phone?.message ||
      formErrors.password?.message ||
      formErrors.email?.message ||
      formErrors.name?.message;

    if (message) {
      toast.error(message);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="auth-page !min-h-0 flex-1">
      <div className="auth-shell grid lg:grid-cols-2">
        <section className="auth-left">
          <div className="max-w-md mx-auto">
            <h1 className="text-4xl font-bold text-[#3d2b1f] mb-1">Register</h1>
            <p className="text-sm text-[#7b6653] mb-6">
              Create your <span className="brand-wordmark">NeighborGood</span> account
            </p>

            <div className="auth-form-card">
              <h2 className="text-lg font-semibold text-[#3d2b1f] mb-4">Register as</h2>

              <div className="grid grid-cols-2 gap-3 mb-6">
                {[
                  { key: "donor", title: "Donor", subtitle: "Post donations" },
                  { key: "receiver", title: "Receiver", subtitle: "Receive donations" },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setRole(item.key)}
                    className={`border rounded-xl p-3 text-center transition-all ${
                      role === item.key
                        ? "border-brand-500 bg-brand-50 text-[#3d2b1f]"
                        : "border-[#e5d8c7] bg-white text-[#5f4a38] hover:bg-[#faf2e7]"
                    }`}
                  >
                    <div className="font-semibold text-xs capitalize">{item.title}</div>
                    <div className="text-[11px] mt-0.5 opacity-80">{item.subtitle}</div>
                  </button>
                ))}
              </div>

              <form onSubmit={handleSubmit(onSubmit, onInvalid)}>
                <InputField
                  label="Full name"
                  name="name"
                  register={register}
                  error={errors.name}
                  placeholder="Your full name"
                  required
                  {...register("name", {
                    required: "Name is required",
                  })}
                />
                <InputField
                  label="Email address"
                  name="email"
                  type="email"
                  register={register}
                  error={errors.email}
                  placeholder="you@example.com"
                  required
                  {...register("email", { required: "Email is required" })}
                />
                <InputField
                  label="Phone number"
                  name="phone"
                  register={register}
                  error={errors.phone}
                  placeholder="10-digit Indian mobile number"
                  required
                  {...register("phone", {
                    required: "Phone is required",
                    validate: {
                      digitsOnly: (value) =>
                        /^\d+$/.test(String(value || "").trim()) ||
                        "Phone number must contain digits only",
                      maxLength: (value) =>
                        String(value || "").trim().length <= 10 ||
                        "Phone number cannot exceed 10 digits",
                      minLength: (value) =>
                        String(value || "").trim().length >= 10 ||
                        "Phone number must be exactly 10 digits",
                      validStart: (value) =>
                        /^[6-9]/.test(String(value || "").trim()) ||
                        "Phone number must start with 6, 7, 8, or 9",
                    },
                  })}
                />
                {isPhoneTooLong && (
                  <p className="text-xs text-amber-600 -mt-3 mb-3">
                    Warning: you entered more than 10 digits. Only 10-digit numbers are allowed.
                  </p>
                )}

                <InputField
                  label="Password"
                  name="password"
                  type="password"
                  register={register}
                  error={errors.password}
                  placeholder="Min 8 chars, upper, lower, number, special"
                  required
                  {...register("password", {
                    required: "Password is required",
                    validate: {
                      minLength: (value) =>
                        String(value || "").length >= 8 ||
                        "Password must be at least 8 characters",
                      upper: (value) =>
                        /[A-Z]/.test(String(value || "")) ||
                        "Password must include at least one uppercase letter",
                      lower: (value) =>
                        /[a-z]/.test(String(value || "")) ||
                        "Password must include at least one lowercase letter",
                      number: (value) =>
                        /\d/.test(String(value || "")) ||
                        "Password must include at least one number",
                      special: (value) =>
                        /[^A-Za-z0-9]/.test(String(value || "")) ||
                        "Password must include at least one special character",
                    },
                  })}
                />
                {isPasswordWeak && (
                  <p className="text-xs text-amber-600 -mt-3 mb-3">
                    Warning: password must include 8+ chars, uppercase, lowercase, number, and special character.
                  </p>
                )}

                {needsProof && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-[#5d4938] mb-1">
                      NGO Certificate <span className="text-red-500">*</span>
                    </label>
                    <div
                      className={`border-2 border-dashed rounded-lg p-4 text-center cursor-pointer transition-colors ${
                        certFile
                          ? "border-brand-400 bg-brand-50"
                          : "border-[#e5d8c7] bg-white hover:border-brand-400"
                      }`}
                    >
                      <input
                        type="file"
                        id="cert"
                        accept=".jpg,.jpeg,.png,.webp,.pdf"
                        className="hidden"
                        onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                      />
                      <label htmlFor="cert" className="cursor-pointer">
                        {certFile ? (
                          <>
                            <p className="text-brand-700 font-medium text-sm">Selected: {certFile.name}</p>
                            <p className="text-xs text-[#7b6653] mt-1">Click to change</p>
                          </>
                        ) : (
                          <>
                            <p className="text-sm text-[#5f4a38] font-medium">Upload certificate</p>
                            <p className="text-xs text-[#907a67] mt-1">JPG, PNG, WEBP or PDF (max 5MB)</p>
                          </>
                        )}
                      </label>
                    </div>
                    <p className="text-xs text-[#7b6653] mt-1">Required for admin verification</p>
                  </div>
                )}

                <button type="submit" disabled={loading} className="btn-primary w-full mt-2">
                  {loading ? "Creating account..." : "Create account"}
                </button>
              </form>

              <p className="text-center text-sm text-[#7b6653] mt-5">
                Already have an account?{" "}
                <Link to="/login" className="text-brand-700 font-semibold hover:underline">
                  Sign in
                </Link>
              </p>
            </div>
          </div>
        </section>

        <section className="auth-right min-h-[640px]">
          <img
            src={authVisual}
            alt="NeighborGood donations collage"
            className="!object-fill"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#4b2f18]/45 to-transparent" />
          <div className="absolute bottom-8 left-8 right-8 text-white">
            <p className="text-2xl font-bold leading-tight">
              Join <span className="brand-wordmark">NeighborGood</span>
            </p>
            <p className="text-sm mt-2 text-white/90">
              Start donating or receiving with one trusted community platform.
            </p>
          </div>
        </section>
      </div>
      </div>
      <footer className="pb-3 text-center text-sm text-[#7b6653]">
        &copy; {year} <span className="brand-wordmark">NeighborGood</span>. All rights reserved.
      </footer>
    </div>
  );
}
