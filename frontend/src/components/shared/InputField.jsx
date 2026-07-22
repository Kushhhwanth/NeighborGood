export default function InputField({
  label, name, type = "text", register,
  error, placeholder, required, className = "", ...rest
}) {
  return (
    <div className={`mb-4 ${className}`}>
      {label && (
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      <input
        type={type}
        placeholder={placeholder}
        className={`input-field ${error ? "border-red-400 focus:ring-red-400" : ""}`}
        {...(register ? register(name) : {})}
        {...rest}
      />
      {error && <p className="mt-1 text-xs text-red-500">{error.message}</p>}
    </div>
  );
}