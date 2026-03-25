import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

export default function AuthCallback() {
  const hasProcessed = useRef(false);
  const navigate = useNavigate();
  const { processSession } = useAuth();

  useEffect(() => {
    // Use useRef for the processed flag to prevent race conditions under StrictMode
    if (hasProcessed.current) return;
    hasProcessed.current = true;

    const hash = window.location.hash;
    const sessionId = hash.split("session_id=")[1];

    if (!sessionId) {
      navigate("/auth");
      return;
    }

    processSession(sessionId)
      .then(() => {
        // Clear the hash and navigate to home
        window.history.replaceState(null, "", window.location.pathname);
        navigate("/", { replace: true });
      })
      .catch(() => {
        navigate("/auth");
      });
  }, [navigate, processSession]);

  // No loading UI - process silently
  return null;
}
