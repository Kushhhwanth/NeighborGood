import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import InputField from "../../components/shared/InputField";
import {
  changePasswordWithOld,
  requestPasswordResetCode,
  resetPasswordWithCode,
} from "../../services/auth.service";

const isStrongPassword = (value) =>
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(String(value || ""));

export default function ForgotPassword() {
  const [mode, setMode] = useState("old");
  const [loadingOld, setLoadingOld] = useState(false);
  const [loadingCode, setLoadingCode] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);

  const {
    register: registerOld,
    handleSubmit: handleSubmitOld,
    watch: watchOld,
    formState: { errors: oldErrors },
  } = useForm();

  const {
    register: registerCode,
    handleSubmit: handleSubmitCode,
    watch: watchCode,
    getValues: getCodeValues,
    trigger: triggerCode,
    formState: { errors: codeErrors },
  } = useForm();

  const oldNewPassword = watchOld("newPassword", "");
  const oldPasswordValue = watchOld("oldPassword", "");
  const codeNewPassword = watchCode("newPassword", "");

  const showOldPasswordWarning = useMemo(
    () => oldNewPassword.length > 0 && !isStrongPassword(oldNewPassword),
    [oldNewPassword]
  );

  const showCodePasswordWarning = useMemo(
    () => codeNewPassword.length > 0 && !isStrongPassword(codeNewPassword),
    [codeNewPassword]
  );

  const onInvalid = (errors) => {
    const message =
      errors.email?.message ||
      errors.oldPassword?.message ||
      errors.newPassword?.message ||
      errors.confirmNewPassword?.message ||
      errors.code?.message;

    if (message) {
      toast.error(message);
    }
  };

  const submitWithOldPassword = async (data) => {
    setLoadingOld(true);
    try {
      const payload = {
        email: String(data.email || "").trim().toLowerCase(),
        oldPassword: String(data.oldPassword || ""),
        newPassword: String(data.newPassword || ""),
        confirmNewPassword: String(data.confirmNewPassword || ""),
      };

      const res = await changePasswordWithOld(payload);
      toast.success(res.data?.message || "Password changed successfully");
    } catch (err) {
      toast.error(err.message || err.response?.data?.message || "Failed to change password");
    } finally {
      setLoadingOld(false);
    }
  };

  const sendCode = async () => {
    const isEmailValid = await triggerCode("email");
    if (!isEmailValid) {
      toast.error(codeErrors.email?.message || "Enter a valid email first");
      return;
    }

    setSendingCode(true);
    try {
      const email = String(getCodeValues("email") || "").trim().toLowerCase();
      const res = await requestPasswordResetCode({ email });
      toast.success(res.data?.message || "Code sent to your email");
    } catch (err) {
      toast.error(err.message || err.response?.data?.message || "Failed to send code");
    } finally {
      setSendingCode(false);
    }
  };

  const submitWithCode = async (data) => {
    setLoadingCode(true);
    try {
      const payload = {
        email: String(data.email || "").trim().toLowerCase(),
        code: String(data.code || "").trim(),
        newPassword: String(data.newPassword || ""),
        confirmNewPassword: String(data.confirmNewPassword || ""),
      };

      const res = await resetPasswordWithCode(payload);
      toast.success(res.data?.message || "Password reset successful");
    } catch (err) {
      toast.error(err.message || err.response?.data?.message || "Failed to reset password");
    } finally {
      setLoadingCode(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-[#3d2b1f]">Password recovery</h1>
          <p className="text-[#7b6653] text-sm mt-1">Update your password securely</p>
        </div>

        <div className="card shadow-sm">
          <div className="grid grid-cols-2 gap-2 mb-5">
            <button
              type="button"
              onClick={() => setMode("old")}
              className={`rounded-lg px-3 py-2 text-sm font-medium border ${
                mode === "old"
                  ? "bg-brand-50 border-brand-500 text-brand-700"
                  : "border-[#e5d8c7] text-[#6b5544] hover:bg-[#faf2e7]"
              }`}
            >
              Use old password
            </button>
            <button
              type="button"
              onClick={() => setMode("code")}
              className={`rounded-lg px-3 py-2 text-sm font-medium border ${
                mode === "code"
                  ? "bg-brand-50 border-brand-500 text-brand-700"
                  : "border-[#e5d8c7] text-[#6b5544] hover:bg-[#faf2e7]"
              }`}
            >
              Forgot old password
            </button>
          </div>

          {mode === "old" ? (
            <form onSubmit={handleSubmitOld(submitWithOldPassword, onInvalid)}>
              <InputField
                label="Email address"
                name="email"
                type="email"
                register={registerOld}
                error={oldErrors.email}
                placeholder="you@example.com"
                required
                {...registerOld("email", {
                  required: "Email is required",
                  pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email address" },
                })}
              />
              <InputField
                label="Old password"
                name="oldPassword"
                type="password"
                register={registerOld}
                error={oldErrors.oldPassword}
                placeholder="Enter your current password"
                required
                {...registerOld("oldPassword", { required: "Old password is required" })}
              />
              <InputField
                label="New password"
                name="newPassword"
                type="password"
                register={registerOld}
                error={oldErrors.newPassword}
                placeholder="8+ chars, upper, lower, number, special"
                required
                {...registerOld("newPassword", {
                  required: "New password is required",
                  validate: {
                    strong: (value) =>
                      isStrongPassword(value) ||
                      "Password must include upper, lower, number, special and be 8+ chars",
                    notSameAsOld: (value) =>
                      String(value || "") !== String(oldPasswordValue || "") ||
                      "New password must be different from old password",
                  },
                })}
              />
              {showOldPasswordWarning && (
                <p className="text-xs text-amber-500 -mt-3 mb-3">
                  Warning: use 8+ chars with uppercase, lowercase, number and special character.
                </p>
              )}
              <InputField
                label="Re-confirm new password"
                name="confirmNewPassword"
                type="password"
                register={registerOld}
                error={oldErrors.confirmNewPassword}
                placeholder="Re-enter new password"
                required
                {...registerOld("confirmNewPassword", {
                  required: "Please confirm new password",
                  validate: (value) =>
                    value === oldNewPassword || "New password and confirm password do not match",
                })}
              />
              <button type="submit" disabled={loadingOld} className="btn-primary w-full mt-2">
                {loadingOld ? "Updating password..." : "Change password"}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmitCode(submitWithCode, onInvalid)}>
              <InputField
                label="Email address"
                name="email"
                type="email"
                register={registerCode}
                error={codeErrors.email}
                placeholder="you@example.com"
                required
                {...registerCode("email", {
                  required: "Email is required",
                  pattern: { value: /^\S+@\S+\.\S+$/, message: "Enter a valid email address" },
                })}
              />

              <button
                type="button"
                onClick={sendCode}
                disabled={sendingCode}
                className="w-full rounded-lg border border-brand-300 bg-brand-50 text-brand-700 py-2.5 text-sm font-medium hover:bg-brand-100 transition-colors mb-4 disabled:opacity-60"
              >
                {sendingCode ? "Sending code..." : "Send code to email"}
              </button>

              <InputField
                label="Verification code"
                name="code"
                register={registerCode}
                error={codeErrors.code}
                placeholder="Enter 6-digit code"
                required
                {...registerCode("code", {
                  required: "Code is required",
                  pattern: { value: /^\d{6}$/, message: "Enter a valid 6-digit code" },
                })}
              />
              <InputField
                label="New password"
                name="newPassword"
                type="password"
                register={registerCode}
                error={codeErrors.newPassword}
                placeholder="8+ chars, upper, lower, number, special"
                required
                {...registerCode("newPassword", {
                  required: "New password is required",
                  validate: (value) =>
                    isStrongPassword(value) ||
                    "Password must include upper, lower, number, special and be 8+ chars",
                })}
              />
              {showCodePasswordWarning && (
                <p className="text-xs text-amber-500 -mt-3 mb-3">
                  Warning: use 8+ chars with uppercase, lowercase, number and special character.
                </p>
              )}
              <InputField
                label="Re-confirm new password"
                name="confirmNewPassword"
                type="password"
                register={registerCode}
                error={codeErrors.confirmNewPassword}
                placeholder="Re-enter new password"
                required
                {...registerCode("confirmNewPassword", {
                  required: "Please confirm new password",
                  validate: (value) =>
                    value === codeNewPassword || "New password and confirm password do not match",
                })}
              />
              <button type="submit" disabled={loadingCode} className="btn-primary w-full mt-2">
                {loadingCode ? "Updating password..." : "Reset password with code"}
              </button>
            </form>
          )}

          <p className="text-center text-sm text-[#7b6653] mt-5">
            Back to{" "}
            <Link to="/login" className="text-brand-700 font-medium hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
