import { useEffect, useState } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import client, { errorMessage, setSessionExpiredHandler } from "../../api/client";
import { UserContext } from "../../hooks/useUser";

// Wraps every signed-in page: checks the session once, then shares who is signed in.
export default function RequireAuth() {
  const navigate = useNavigate();
  const [state, setState] = useState({ user: null, signedOut: false, error: "" });

  useEffect(() => {
    setSessionExpiredHandler(() => navigate("/login", { replace: true, state: { expired: true } }));
    client
      .get("/auth/me")
      .then((res) => setState({ user: res.data, signedOut: false, error: "" }))
      .catch((err) => {
        // An expired session is already handled above.
        if (err.response?.status !== 401) setState({ user: null, signedOut: false, error: errorMessage(err) });
        else setState({ user: null, signedOut: true, error: "" });
      });
    return () => setSessionExpiredHandler(() => {});
  }, [navigate]);

  if (state.signedOut) return <Navigate to="/login" replace />;
  if (state.error) return <p className="page-message error-text">{state.error}</p>;
  if (!state.user) return <p className="page-message">Loading...</p>;
  return (
    <UserContext.Provider value={state.user}>
      <Outlet />
    </UserContext.Provider>
  );
}
