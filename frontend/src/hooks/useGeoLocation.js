import { useState, useEffect } from "react";
import { updateMyLocation } from "../services/user.service";

const useGeoLocation = () => {
  const [location, setLocation] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);

  const detectLocation = () => {
    setLoading(true);
    setError(null);

    const isSecureLocalhost =
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1" ||
      window.location.hostname === "[::1]";

    if (!window.isSecureContext && !isSecureLocalhost) {
      setError("Location works only on HTTPS (or localhost). Open the app on localhost or HTTPS.");
      setLoading(false);
      return;
    }

    if (!navigator.geolocation) {
      setError("Geolocation not supported by this browser");
      setLoading(false);
      return;
    }

    const success = (pos) => {
      const { latitude, longitude } = pos.coords;

      setLocation({
        lat: latitude,
        lng: longitude,
      });

      // Best-effort sync to backend for location-aware features (notifications, proximity).
      updateMyLocation({ lat: latitude, lng: longitude }).catch(() => {});

      setError(null);
      setLoading(false);
    };

    const failure = (err) => {
      let message = "Unable to retrieve location";

      switch (err.code) {
        case err.PERMISSION_DENIED:
          message = "Location permission denied. Enable location access in browser site settings.";
          break;
        case err.POSITION_UNAVAILABLE:
          message = "Location unavailable";
          break;
        case err.TIMEOUT:
          message = "Location request timed out";
          break;
        default:
          message = "Unknown location error";
      }

      setError(message);
      setLoading(false);
    };

    navigator.geolocation.getCurrentPosition(success, failure, {
      enableHighAccuracy: true,
      timeout: 15000,
      maximumAge: 30000,
    });
  };

  useEffect(() => {
    detectLocation();
  }, []);

  return {
    location,  // { lat, lng }
    error,
    loading,
    refetch: detectLocation,
  };
};

export default useGeoLocation;
