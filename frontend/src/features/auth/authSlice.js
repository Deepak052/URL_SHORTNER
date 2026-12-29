import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiFetch, setAuthToken } from "../../utils/api.js";

const API_BASE = "/api/auth";

export const checkSession = createAsyncThunk("auth/checkSession", async () => {
  try {
    const { response, data } = await apiFetch(`${API_BASE}/me`);
    if (!response.ok || !data?.success) {
      return null;
    }
    if (!data.data) {
      setAuthToken(null);
    }
    return data.data;
  } catch {
    return null;
  }
});

export const registerUser = createAsyncThunk(
  "auth/registerUser",
  async ({ name, email, password }, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(`${API_BASE}/register`, {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to register account.");
      }
      if (data.token) setAuthToken(data.token);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const loginUser = createAsyncThunk(
  "auth/loginUser",
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(`${API_BASE}/login`, {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Invalid credentials.");
      }
      if (data.token) setAuthToken(data.token);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const googleLogin = createAsyncThunk(
  "auth/googleLogin",
  async ({ credential }, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(`${API_BASE}/google`, {
        method: "POST",
        body: JSON.stringify({ credential }),
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Google authentication failed.");
      }
      if (data.token) setAuthToken(data.token);
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async ({ name, currentPassword, newPassword }, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(`${API_BASE}/profile`, {
        method: "PUT",
        body: JSON.stringify({ name, currentPassword, newPassword }),
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to update profile.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const logoutUser = createAsyncThunk("auth/logoutUser", async () => {
  try {
    await apiFetch(`${API_BASE}/logout`, { method: "POST" });
  } catch {
    // Still clear client session even if server is temporarily unreachable
  } finally {
    setAuthToken(null);
  }
  return null;
});

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: null,
    loading: true,
    error: null,
  },
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkSession.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(checkSession.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(checkSession.rejected, (state) => {
        state.loading = false;
        state.user = null;
      })
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(googleLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(googleLogin.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(googleLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.loading = false;
        state.user = null;
        state.error = null;
      });
  },
});

export const { clearAuthError } = authSlice.actions;
export default authSlice.reducer;
