import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { checkSession, registerUser, loginUser, googleLogin, logoutUser } from "../auth/authSlice.js";

const API_BASE = "/api/url";

const loadSavedLinks = () => {
  try {
    const saved = localStorage.getItem("shortened_links");
    const parsed = saved ? JSON.parse(saved) : [];
    return parsed.slice(0, 10); // Cap history to 10 items
  } catch (e) {
    return [];
  }
};

const saveLinks = (links, isLoggedIn = false) => {
  if (isLoggedIn) {
    try {
      localStorage.removeItem("shortened_links");
    } catch (e) { }
    return;
  }
  try {
    localStorage.setItem("shortened_links", JSON.stringify(links));
  } catch (e) { }
};

export const shortenUrl = createAsyncThunk(
  "urls/shortenUrl",
  async ({ originalUrl, customAlias, expirationDate, title, password }, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/shorten`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          originalUrl,
          customAlias: customAlias || undefined,
          expirationDate: expirationDate || undefined,
          title: title || undefined,
          password: password || undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        return rejectWithValue(data.message || "Failed to shorten URL.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const updateUrl = createAsyncThunk(
  "urls/updateUrl",
  async ({ shortCode, originalUrl, expirationDate, isActive, title, password }, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/${shortCode}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ originalUrl, expirationDate, isActive, title, password }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        return rejectWithValue(data.message || "Failed to update URL.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const deleteUrl = createAsyncThunk(
  "urls/deleteUrl",
  async (shortCode, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/${shortCode}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        return rejectWithValue(data.message || "Failed to delete URL.");
      }
      return shortCode;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const fetchBatchUrls = createAsyncThunk(
  "urls/fetchBatchUrls",
  async (shortCodes, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/batch`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shortCodes }),
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        return rejectWithValue(data.message || "Failed to sync links.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const fetchMyLinks = createAsyncThunk(
  "urls/fetchMyLinks",
  async (_, { rejectWithValue }) => {
    try {
      const response = await fetch(`${API_BASE}/my-links`);
      const data = await response.json();
      if (!response.ok || !data.success) {
        return rejectWithValue(data.message || "Failed to fetch your saved links.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

const urlSlice = createSlice({
  name: "urls",
  initialState: {
    items: loadSavedLinks(),
    loading: false,
    error: null,
    lastCreated: null,
    isLoggedIn: false,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearLastCreated: (state) => {
      state.lastCreated = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Shorten URL
      .addCase(shortenUrl.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(shortenUrl.fulfilled, (state, action) => {
        state.loading = false;
        state.lastCreated = action.payload;
        let newItems = [action.payload, ...state.items.filter((i) => i.shortCode !== action.payload.shortCode)];
        if (!state.isLoggedIn) {
          newItems = newItems.slice(0, 10); // Cap guest history
        }
        state.items = newItems;
        saveLinks(state.items, state.isLoggedIn);
      })
      .addCase(shortenUrl.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update URL
      .addCase(updateUrl.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUrl.fulfilled, (state, action) => {
        state.loading = false;
        state.items = state.items.map((item) =>
          item.shortCode === action.payload.shortCode ? { ...item, ...action.payload } : item
        );
        saveLinks(state.items, state.isLoggedIn);
      })
      .addCase(updateUrl.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Delete URL
      .addCase(deleteUrl.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteUrl.fulfilled, (state, action) => {
        state.loading = false;
        state.items = state.items.filter((item) => item.shortCode !== action.payload);
        saveLinks(state.items, state.isLoggedIn);
      })
      .addCase(deleteUrl.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Batch URLs
      .addCase(fetchBatchUrls.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBatchUrls.fulfilled, (state, action) => {
        state.loading = false;
        const fetchedMap = new Map(action.payload.map((item) => [item.shortCode, item]));
        if (state.isLoggedIn) {
          // Merge batch adopted links without discarding other profile links
          const updatedItems = state.items.map((item) => {
            if (fetchedMap.has(item.shortCode)) {
              return { ...item, ...fetchedMap.get(item.shortCode) };
            }
            return item;
          });
          const existingCodes = new Set(state.items.map((i) => i.shortCode));
          const newItems = action.payload.filter((i) => !existingCodes.has(i.shortCode));
          state.items = [...newItems, ...updatedItems];
        } else {
          // Guest mode: Keep only local storage links present on the server
          state.items = state.items
            .filter((localItem) => fetchedMap.has(localItem.shortCode))
            .map((localItem) => {
              return { ...localItem, ...fetchedMap.get(localItem.shortCode) };
            });
        }
        saveLinks(state.items, state.isLoggedIn);
      })
      .addCase(fetchBatchUrls.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch My Links (user profile links)
      .addCase(fetchMyLinks.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyLinks.fulfilled, (state, action) => {
        state.loading = false;
        const serverMap = new Map(action.payload.map((item) => [item.shortCode, item]));
        const localFiltered = state.items.filter((item) => !serverMap.has(item.shortCode));
        state.items = [...action.payload, ...localFiltered];
        saveLinks(state.items, state.isLoggedIn);
      })
      .addCase(fetchMyLinks.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Auth Integration Cases
      .addCase(checkSession.fulfilled, (state, action) => {
        state.isLoggedIn = !!action.payload;
        if (state.isLoggedIn) {
          saveLinks([], true);
        }
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.isLoggedIn = true;
        saveLinks([], true);
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.isLoggedIn = true;
        saveLinks([], true);
      })
      .addCase(googleLogin.fulfilled, (state, action) => {
        state.isLoggedIn = true;
        saveLinks([], true);
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.isLoggedIn = false;
        state.items = [];
        saveLinks([], false);
      });
  },
});

export const { clearError, clearLastCreated } = urlSlice.actions;
export default urlSlice.reducer;
