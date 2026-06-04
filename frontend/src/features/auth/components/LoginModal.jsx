import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { loginUser, googleLogin, clearAuthError } from "../authSlice.js";
import Modal from "../../../components/common/Modal.jsx";
import Input from "../../../components/common/Input.jsx";
import Button from "../../../components/common/Button.jsx";
import Alert from "../../../components/common/Alert.jsx";
import { Mail, Lock, LogIn } from "lucide-react";

export default function LoginModal({ isOpen, onClose, onSwitchToSignup }) {
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.auth);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

  // Initialize and Render Google Sign-in Button
  useEffect(() => {
    if (isOpen) {
      dispatch(clearAuthError());
      setEmail("");
      setPassword("");
    }

    if (isOpen && window.google && GOOGLE_CLIENT_ID) {
      try {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCallback,
          ux_mode: "popup",
        });
        window.google.accounts.id.renderButton(
          document.getElementById("google-signin-btn"),
          {
            theme: "filled_dark",
            size: "large",
            width: "350",
            shape: "pill",
            text: "signin_with",
          }
        );
      } catch (err) {
        console.error("Failed to render Google button:", err);
      }
    }
  }, [isOpen, GOOGLE_CLIENT_ID]);

  const handleGoogleCallback = (response) => {
    // response.credential contains the Google ID Token JWT
    dispatch(googleLogin({ credential: response.credential })).then((action) => {
      if (action.type.endsWith("fulfilled")) {
        onClose();
      }
    });
  };

  const handleLocalLogin = (e) => {
    e.preventDefault();
    if (!email || !password) return;

    dispatch(loginUser({ email, password })).then((action) => {
      if (action.type.endsWith("fulfilled")) {
        onClose();
      }
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Sign In to Trimly">
      <div className="space-y-5">
        {error && (
          <Alert type="error" onClose={() => dispatch(clearAuthError())}>
            {error}
          </Alert>
        )}

        <form onSubmit={handleLocalLogin} className="space-y-4">
          <Input
            label="Email Address"
            type="email"
            required
            placeholder="name@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            icon={Mail}
          />

          <Input
            label="Password"
            type="password"
            required
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={Lock}
          />

          <Button type="submit" variant="primary" loading={loading} className="w-full h-11 mt-2">
            <LogIn className="h-4 w-4 mr-2" />
            <span>Sign In</span>
          </Button>
        </form>

        {/* {GOOGLE_CLIENT_ID ? (
          <div className="space-y-3.5 pt-4 border-t border-slate-800 flex flex-col items-center">
            <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">Or continue with</div>
            <div id="google-signin-btn" className="w-full flex justify-center h-10 overflow-hidden"></div>
          </div>
        ) : (
          <div className="pt-4 border-t border-slate-800 text-center">
            <p className="text-[10px] text-slate-600 font-semibold italic">
              Google authentication is available once VITE_GOOGLE_CLIENT_ID is configured in the environment.
            </p>
          </div>
        )} */}

        <div className="text-center text-xs text-slate-500 pt-2">
          Don't have an account?{" "}
          <button
            onClick={onSwitchToSignup}
            className="text-indigo-400 hover:text-indigo-300 font-bold focus:outline-none cursor-pointer hover:underline"
          >
            Sign Up
          </button>
        </div>
      </div>
    </Modal>
  );
}
