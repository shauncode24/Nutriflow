import React, { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import { FormAlert } from "../components/ui/errors";
import { focusInvalid } from "../components/ui/focusInvalid";
import { toast } from "../components/ui/toast";
import { useAction } from "../hooks/useAction";
import { checkFields } from "../utils/checkFields";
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
  const [created, setCreated] = useState(false);
  const [errors, setErrors] = useState({});
  const sending = useAction();
  const formRef = useRef(null);

  const rules = {
    username: { label: "a username", required: true },
    pass: { label: "a password", required: true, minLength: isSignup ? 8 : undefined },
  };

  const serverField = ["username", "pass"].includes(sending.error?.field) ? sending.error.field : null;
  const errorFor = (key) => errors[key] ?? (serverField === key ? sending.error.message : undefined);

  const set = (key, update) => (e) => {
    sending.reset();
    setErrors((current) => ({ ...current, [key]: undefined }));
    update(e.target.value);
  };

  const submit = (e) => {
    e.preventDefault();
    setCreated(false);
    const found = checkFields(rules, { username, pass });
    if (isSignup && pass !== confirmPass) found.confirm = "Passwords do not match.";
    setErrors(found);
    if (Object.keys(found).length) return focusInvalid(formRef.current);

    // The error object holds the request body, so it is not logged.
    return sending.run(
      async () => {
        if (isSignup) {
          await registerUser(username, pass);
          setIsSignup(false);
          setConfirmPass("");
          setCreated(true);
          toast.success("Account created. Sign in to continue.");
        } else {
          await loginUser(username, pass);
          navigate("/main");
        }
      },
      { context: isSignup ? "Couldn't create the account" : "Couldn't sign in" }
    );
  };

  const switchMode = (signup) => {
    setIsSignup(signup);
    setErrors({});
    setCreated(false);
    sending.reset();
  };

  return (
    <div className="default-login body-div">
      <div className="theme-corner">
        <ThemeSwitch compact />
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

        {expired && !sending.error && !created && (
          <div className="info-text" style={{ color: "var(--color-text-on-brand)" }}>
            Please sign in again.
          </div>
        )}
        <form ref={formRef} className="login-form" onSubmit={submit} noValidate>
          <Input
            inputLabel="USERNAME"
            type="text"
            place="Username"
            autoComplete="username"
            functionValue={set("username", setUsername)}
            error={errorFor("username")}
          />
          <Input
            inputLabel="PASSWORD"
            type="password"
            place="Password"
            autoComplete={isSignup ? "new-password" : "current-password"}
            functionValue={set("pass", setPassword)}
            error={errorFor("pass")}
          />

          {isSignup && (
            <Input
              inputLabel="CONFIRM PASSWORD"
              type="password"
              place="Re-enter Password"
              autoComplete="new-password"
              functionValue={set("confirm", setConfirmPass)}
              error={errorFor("confirm")}
            />
          )}

          {!serverField && <FormAlert error={sending.error} />}

          <Button
            type="submit"
            className="default-login submit-button"
            pending={sending.pending}
            pendingLabel={isSignup ? "Creating account" : "Signing in"}
          >
            {isSignup ? "Sign Up" : "Sign In"}
          </Button>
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