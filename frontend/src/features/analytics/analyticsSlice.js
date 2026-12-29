import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { apiFetch } from "../../utils/api.js";

const API_BASE = "/api/url";

export const fetchAnalytics = createAsyncThunk(
  "analytics/fetchAnalytics",
  async (shortCode, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(
        `${API_BASE}/analytics/${encodeURIComponent(shortCode)}`
      );
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to fetch analytics.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

const analyticsSlice = createSlice({
  name: "analytics",
  initialState: {
    current: null,
    loading: false,
    error: null,
  },
  reducers: {
    clearCurrentAnalytics: (state) => {
      state.current = null;
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAnalytics.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.loading = false;
        state.current = action.payload;
      })
      .addCase(fetchAnalytics.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearCurrentAnalytics } = analyticsSlice.actions;
export default analyticsSlice.reducer;
