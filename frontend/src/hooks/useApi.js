import { useState, useCallback } from "react";
import toast from "react-hot-toast";

const useApi = (fn, options = {}) => {
  const { showSuccess = false, successMessage = "Success" } = options;

  const [loading, setLoading] = useState(false);
  const [data, setData]       = useState(null);
  const [error, setError]     = useState(null);

  const execute = useCallback(
    async (...args) => {
      setLoading(true);
      setError(null);

      try {
        const res = await fn(...args);

        // Axios safety
        const responseData = res?.data ?? res;

        setData(responseData);

        if (showSuccess) {
          toast.success(responseData?.message || successMessage);
        }

        return responseData;
      } catch (err) {
        const msg =
          err?.response?.data?.message ||
          err?.message ||
          "Something went wrong";

        setError(msg);
        toast.error(msg);

        throw err;
      } finally {
        setLoading(false);
      }
    },
    [fn, showSuccess, successMessage]
  );

  return { execute, loading, data, error };
};

export default useApi;