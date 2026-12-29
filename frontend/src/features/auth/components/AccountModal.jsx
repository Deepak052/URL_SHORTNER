import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { updateProfile, clearAuthError } from "../authSlice.js";
import { useNotification } from "../../../context/useNotification.js";
import Modal from "../../../components/common/Modal.jsx";
import Input from "../../../components/common/Input.jsx";
import Button from "../../../components/common/Button.jsx";
import Alert from "../../../components/common/Alert.jsx";
import { User, Lock, KeyRound, Save } from "lucide-react";

export default function AccountModal({ isOpen, onClose }) {
  const { user } = useSelector((state) => state.auth);
  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Account Settings">
      {isOpen && user && (
        <AccountModalForm key={user.id} user={user} onClose={onClose} />
      )}
    </Modal>
  );
}

function AccountModalForm({ user, onClose }) {
  const dispatch = useDispatch();
  const { showNotification } = useNotification();
  const { loading, error } = useSelector((state) => state.auth);

  const [name, setName] = useState(user.name || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [localError, setLocalError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    setLocalError("");

    if (!name.trim()) {
      setLocalError("Display name cannot be empty.");
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setLocalError("New password must be at least 6 characters long.");
      return;
    }

    dispatch(
      updateProfile({
        name: name.trim(),
        currentPassword: currentPassword || undefined,
        newPassword: newPassword || undefined,
      })
    ).then((action) => {
      if (action.type.endsWith("fulfilled")) {
        showNotification("Account updated successfully!", "success");
        onClose();
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
        {(error || localError) && (
          <Alert
            type="error"
            onClose={() => {
              dispatch(clearAuthError());
              setLocalError("");
            }}
          >
            {localError || error}
          </Alert>
        )}

        <div className="p-3 bg-slate-950/50 border border-slate-800/80 rounded-xl">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Email Address
          </div>
          <div className="text-sm font-medium text-slate-300 mt-0.5">{user?.email}</div>
        </div>

        <Input
          label="Display Name"
          type="text"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          icon={User}
          placeholder="Your name"
        />

        <div className="pt-3 border-t border-slate-800 space-y-3">
          <p className="text-[11px] font-semibold text-slate-400">
            Change Password (Optional)
          </p>

          {user?.hasPassword && (
            <Input
              label="Current Password"
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              icon={Lock}
              placeholder="Enter current password"
            />
          )}

          <Input
            label="New Password"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            icon={KeyRound}
            placeholder="Min. 6 characters"
          />
        </div>

        <div className="flex justify-end space-x-2.5 pt-4 border-t border-slate-800">
          <Button variant="secondary" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={loading}>
            <Save className="h-4 w-4" />
            <span>Save Changes</span>
          </Button>
        </div>
      </form>
  );
}
