import { useCallback, useEffect, useState } from "react";
import { Navigate, Outlet, useNavigate } from "react-router-dom";
import client, { setSessionExpiredHandler } from "../../api/client";
import { UserContext } from "../../hooks/useUser";
import { toAppError } from "../../utils/errors";
import { PageError } from "./errors";
import { PageLoading } from "./loading";

// Wraps every signed-in page: checks the session once, then shares who is signed in.
export default function RequireAuth() {
  const navigate = useNavigate();
  const [state, setState] = useState({ user: null, error: null });

  const check = useCallback(() => {
    setState({ user: null, error: null });
    client
      .get("/auth/me")
      .then((res) => setState({ user: res.data, error: null }))
      .catch((err) =>
        setState({
          user: null,
          error: toAppError(err, "Couldn't open NutriFlow"),
        }),
      );
  }, []);

  useEffect(() => {
    setSessionExpiredHandler(() =>
      navigate("/login", { replace: true, state: { expired: true } }),
    );
    check();
    return () => setSessionExpiredHandler(() => {});
  }, [navigate, check]);

  // The handler above has already started the move to sign in.
  if (state.error?.kind === "session")
    return <Navigate to="/login" replace state={{ expired: true }} />;
  if (state.error)
    return <PageError error={state.error} onRetry={check} back={null} />;
  if (!state.user) return <PageLoading />;
  return (
    <UserContext.Provider value={state.user}>
      <Outlet />
    </UserContext.Provider>
  );
}
