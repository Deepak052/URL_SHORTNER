import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { registerUser, clearAuthError } from "../authSlice.js";
import Modal from "../../../components/common/Modal.jsx";
import Input from "../../../components/common/Input.jsx";
import Button from "../../../components/common/Button.jsx";
import Alert from "../../../components/common/Alert.jsx";
import { Mail, Lock, UserPlus, Type } from "lucide-react";

export default function SignupModal({ isOpen, onClose, onSwitchToLogin }) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create Your Trimly Account">
      {isOpen && (
        <SignupModalForm onClose={onClose} onSwitchToLogin={onSwitchToLogin} />
      )}
    </Modal>
  );
}

function SignupModalForm({ onClose, onSwitchToLogin }) {
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.auth);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [validationError, setValidationError] = useState("");

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const handleRegister = (e) => {
    e.preventDefault();
    if (!name.trim() || !email || !password) return;

    if (password.length < 6) {
      setValidationError("Password must be at least 6 characters long.");
      return;
    }

    setValidationError("");
    dispatch(registerUser({ name: name.trim(), email, password })).then((action) => {
      if (action.type.endsWith("fulfilled")) {
        onClose();
      }
    });
  };

  return (
    <div className="space-y-5">
        {(error || validationError) && (
          <Alert type="error" onClose={() => {
            dispatch(clearAuthError());
            setValidationError("");
          }}>
            {error || validationError}
          </Alert>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <Input
            label="Full Name"
            type="text"
            required
            placeholder="John Doe"
            value={name}
            onChange={(e) => setName(e.target.value)}
            icon={Type}
          />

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
            placeholder="Min. 6 characters"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            icon={Lock}
          />

          <Button type="submit" variant="primary" loading={loading} className="w-full h-11 mt-2">
            <UserPlus className="h-4 w-4 mr-2" />
            <span>Sign Up</span>
          </Button>
        </form>

        <div className="text-center text-xs text-slate-500 pt-4 border-t border-slate-800">
          Already have an account?{" "}
          <button
            onClick={onSwitchToLogin}
            className="text-indigo-400 hover:text-indigo-300 font-bold focus:outline-none cursor-pointer hover:underline"
          >
            Sign In
          </button>
        </div>
      </div>
  );
}
