import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import InputField from "../../components/shared/InputField";
import authVisual from "../../assets/NG.jpeg";

export default function Login() {
  const { login, requestLoginOtp, verifyLoginOtp } = useAuth();
  const year = new Date().getFullYear();
  const [loading, setLoading] = useState(false);
  const [otpStep, setOtpStep] = useState(false);
  const [emailForOtp, setEmailForOtp] = useState("");
  const [otp, setOtp] = useState("");

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setLoading(true);
    try {
      await login(data);
      toast.success("Welcome back!");
    } catch (err) {
      toast.error(err.message || err.response?.data?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const onRequestOtpLogin = async () => {
    const email = String(getValues("email") || "").trim().toLowerCase();

    if (!email) {
      toast.error("Enter your email first");
      return;
    }

    setLoading(true);
    try {
      const res = await requestLoginOtp({ email });
      setEmailForOtp(res?.email || email);
      setOtpStep(true);
      setOtp("");
      toast.success(res?.message || "OTP sent to your email");
    } catch (err) {
      toast.error(err.message || err.response?.data?.message || "Failed to send OTP");
    } finally {
      setLoading(false);
    }
  };

  const onVerifyOtp = async () => {
    const normalizedOtp = String(otp || "").trim();

    if (!/^\d{6}$/.test(normalizedOtp)) {
      toast.error("Enter a valid 6-digit OTP");
      return;
    }

    setLoading(true);
    try {
      await verifyLoginOtp({
        email: emailForOtp,
        code: normalizedOtp,
      });
      toast.success("Welcome back!");
    } catch (err) {
      toast.error(err.message || err.response?.data?.message || "OTP verification failed");
    } finally {
      setLoading(false);
    }
  };

  const switchAccount = () => {
    setOtpStep(false);
    setOtp("");
    setEmailForOtp("");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <div className="auth-page !min-h-0 flex-1">
        <div className="auth-shell grid lg:grid-cols-2">
          <section className="auth-left">
            <div className="max-w-md mx-auto">
              <h1 className="text-4xl font-bold text-[#3d2b1f] mb-3">
                Welcome to <span className="brand-wordmark">NeighborGood</span>,
              </h1>
              <p className="text-sm text-[#7b6653] mb-6">
                Connecting kindness with purpose.
              </p>

              <div className="auth-form-card">
                {!otpStep ? (
                  <form onSubmit={handleSubmit(onSubmit)}>
                    <h2 className="text-2xl font-semibold text-[#3d2b1f] mb-4">Sign In</h2>
                    <InputField
                      label="Email"
                      name="email"
                      type="email"
                      register={register}
                      error={errors.email}
                      placeholder="Type your email"
                      required
                      {...register("email", {
                        required: "Email is required",
                        pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email address" },
                      })}
                    />
                    <InputField
                      label="Password"
                      name="password"
                      type="password"
                      register={register}
                      error={errors.password}
                      placeholder="Type your password"
                      required
                      {...register("password", { required: "Password is required" })}
                    />

                    <div className="flex justify-end mb-4 text-sm">
                      <Link to="/forgot-password" className="text-brand-700 font-medium hover:underline">
                        Forgot password?
                      </Link>
                    </div>

                    <button type="submit" disabled={loading} className="btn-primary w-full">
                      {loading ? "Signing in..." : "Log in"}
                    </button>
                    <button
                      type="button"
                      onClick={onRequestOtpLogin}
                      disabled={loading}
                      className="btn-secondary w-full mt-2"
                    >
                      Login with OTP
                    </button>
                  </form>
                ) : (
                  <div>
                    <p className="text-sm text-[#6f5a48] mb-4">
                      Enter the 6-digit OTP sent to <span className="font-semibold">{emailForOtp}</span>
                    </p>

                    <div className="mb-4">
                      <label className="block text-sm font-medium text-[#5d4938] mb-1">
                        Email OTP <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        className="input-field"
                        placeholder="Enter 6-digit OTP"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={onVerifyOtp}
                      disabled={loading}
                      className="btn-primary w-full"
                    >
                      {loading ? "Verifying..." : "Verify OTP"}
                    </button>

                    <button
                      type="button"
                      onClick={switchAccount}
                      className="btn-secondary w-full mt-2"
                    >
                      Back to password sign in
                    </button>
                  </div>
                )}

                <p className="text-center text-sm text-[#7b6653] mt-5">
                  Don't have an account?{" "}
                  <Link to="/register" className="text-brand-700 font-semibold hover:underline">
                    Register
                  </Link>
                </p>
              </div>
            </div>
          </section>

          <section className="auth-right min-h-[520px]">
            <img
              src={authVisual}
              alt="NeighborGood donations collage"
              className="!object-fill"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#4b2f18]/45 to-transparent" />
            <div className="absolute bottom-8 left-8 right-8 text-white">
              <p className="text-2xl font-bold leading-tight">
                <span className="brand-wordmark">NeighborGood</span>
              </p>
              <p className="text-sm mt-2 text-white/90">
                Connecting donors, receivers, and communities with care.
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
