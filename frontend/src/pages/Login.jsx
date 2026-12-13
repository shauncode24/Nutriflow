import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import "../styles/Login.css";
import Input from "../components/ui/Input";
import ThemeSwitch from "../components/ui/ThemeSwitch";
import { motion } from "framer-motion";
import { loginUser, registerUser } from "../api/authApi";

function Login() {
  const navigate = useNavigate();
  const expired = useLocation().state?.expired;
  const [username, setUsername] = useState("");
  const [pass, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [isSignup, setIsSignup] = useState(false);
  const [message, setMessage] = useState({ error: "", success: "" });
  const [busy, setBusy] = useState(false);

  const fail = (error) => setMessage({ error, success: "" });

  const submit = async (e) => {
    e.preventDefault();
    if (isSignup && pass !== confirmPass) return fail("Passwords do not match.");
    setBusy(true);
    fail("");
    try {
      if (isSignup) {
        await registerUser(username, pass);
        setIsSignup(false);
        setConfirmPass("");
        setMessage({ error: "", success: "Account created. Sign in to continue." });
      } else {
        await loginUser(username, pass);
        navigate("/main");
      }
    } catch (err) {
      // The error object holds the request body, so it is not logged.
      fail(errorMessage(err, isSignup ? "Could not create the account." : "Could not sign in."));
    } finally {
      setBusy(false);
    }
  };

  const switchMode = (signup) => {
    setIsSignup(signup);
    fail("");
  };

  return (
    <div className="default-login body-div">
      <div className="theme-corner">
        <ThemeSwitch />
      </div>
      <motion.div
        className="default-login container"
        initial={{ y: -50, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1 }}
      >
        <div className="default-login main-label">
          <div className="default-login login-icon">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="16"
              height="16"
              fill="currentColor"
              className="bi bi-person"
              viewBox="0 0 16 16"
            >
              <path d="M8 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6m2-3a2 2 0 1 1-4 0 2 2 0 0 1 4 0m4 8c0 1-1 1-1 1H3s-1 0-1-1 1-4 6-4 6 3 6 4m-1-.004c-.001-.246-.154-.986-.832-1.664C11.516 10.68 10.289 10 8 10s-3.516.68-4.168 1.332c-.678.678-.83 1.418-.832 1.664z" />
            </svg>
          </div>
          <span>{isSignup ? "Create Account" : "Welcome Back"}</span>
          <p>
            {isSignup ? "Sign up to get started" : "Sign in to your account"}
          </p>
        </div>

        {expired && !message.error && !message.success && (
          <div className="info-text" style={{ color: "var(--color-text-on-brand)" }}>
            Please sign in to continue.
          </div>
        )}
        <form className="login-form" onSubmit={submit} noValidate>
          <Input
            inputLabel="USERNAME"
            type="text"
            place="Username"
            autoComplete="username"
            functionValue={(e) => setUsername(e.target.value)}
          />
          <Input
            inputLabel="PASSWORD"
            type="password"
            place="Password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            functionValue={(e) => setPassword(e.target.value)}
          />

          {isSignup && (
            <Input
              inputLabel="CONFIRM PASSWORD"
              type="password"
              place="Re-enter Password"
              autoComplete="new-password"
              functionValue={(e) => setConfirmPass(e.target.value)}
            />
          )}

          {message.error && <div className="error-text">{message.error}</div>}
          {message.success && <div className="success-text">{message.success}</div>}

          <input
            type="submit"
            className="default-login submit-button"
            value={isSignup ? "Sign Up" : "Sign In"}
            disabled={busy}
          />
        </form>

        <div className="default-login sign-in-div">
          {isSignup ? (
            <>
              Already have an account? &nbsp;
              <button
                className="default-login sign-in-button"
                onClick={() => switchMode(false)}
              >
                Sign In
              </button>
            </>
          ) : (
            <>
              Don't have an account? &nbsp;
              <button
                className="default-login sign-in-button"
                onClick={() => switchMode(true)}
              >
                Sign Up
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}

export default Login;