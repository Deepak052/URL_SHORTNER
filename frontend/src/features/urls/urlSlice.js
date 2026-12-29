import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { checkSession, registerUser, loginUser, googleLogin, logoutUser } from "../auth/authSlice.js";
import { apiFetch } from "../../utils/api.js";

const API_BASE = "/api/url";

const loadSavedLinks = () => {
  try {
    const saved = localStorage.getItem("shortened_links");
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 10) : [];
  } catch {
    return [];
  }
};

const saveLinks = (links, isLoggedIn = false) => {
  if (isLoggedIn) {
    try {
      localStorage.removeItem("shortened_links");
    } catch {
      // ignore
    }
    return;
  }
  try {
    localStorage.setItem("shortened_links", JSON.stringify(links));
  } catch {
    // ignore
  }
};

export const shortenUrl = createAsyncThunk(
  "urls/shortenUrl",
  async (
    {
      originalUrl,
      customAlias,
      expirationDate,
      title,
      notes,
      tags,
      maxClicks,
      redirectType,
      utm,
      password,
    },
    { rejectWithValue }
  ) => {
    try {
      const { response, data } = await apiFetch(`${API_BASE}/shorten`, {
        method: "POST",
        body: JSON.stringify({
          originalUrl,
          customAlias: customAlias || undefined,
          expirationDate: expirationDate || undefined,
          title: title || undefined,
          notes: notes || undefined,
          tags: Array.isArray(tags) && tags.length > 0 ? tags : undefined,
          maxClicks: maxClicks ? Number(maxClicks) : undefined,
          redirectType: redirectType ? Number(redirectType) : undefined,
          utm: utm || undefined,
          password: password || undefined,
        }),
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to shorten URL.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const bulkShortenUrls = createAsyncThunk(
  "urls/bulkShortenUrls",
  async (urls, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(`${API_BASE}/bulk-shorten`, {
        method: "POST",
        body: JSON.stringify({ urls }),
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to bulk shorten URLs.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const updateUrl = createAsyncThunk(
  "urls/updateUrl",
  async (
    {
      shortCode,
      newAlias,
      originalUrl,
      expirationDate,
      isActive,
      title,
      notes,
      tags,
      maxClicks,
      redirectType,
      password,
    },
    { rejectWithValue }
  ) => {
    try {
      const payload = {};
      if (newAlias !== undefined) payload.newAlias = newAlias;
      if (originalUrl !== undefined) payload.originalUrl = originalUrl;
      if (expirationDate !== undefined) payload.expirationDate = expirationDate;
      if (isActive !== undefined) payload.isActive = isActive;
      if (title !== undefined) payload.title = title;
      if (notes !== undefined) payload.notes = notes;
      if (tags !== undefined) payload.tags = tags;
      if (maxClicks !== undefined) payload.maxClicks = maxClicks;
      if (redirectType !== undefined) payload.redirectType = redirectType;
      if (password !== undefined) payload.password = password;

      const { response, data } = await apiFetch(`${API_BASE}/${encodeURIComponent(shortCode)}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to update URL.");
      }
      return { oldShortCode: shortCode, updated: data.data };
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const deleteUrl = createAsyncThunk(
  "urls/deleteUrl",
  async (shortCode, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(`${API_BASE}/${encodeURIComponent(shortCode)}`, {
        method: "DELETE",
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to delete URL.");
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
      const { response, data } = await apiFetch(`${API_BASE}/batch`, {
        method: "POST",
        body: JSON.stringify({ shortCodes }),
      });
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to sync links.");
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
      const { response, data } = await apiFetch(`${API_BASE}/my-links`);
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to fetch your saved links.");
      }
      return data.data;
    } catch (error) {
      return rejectWithValue(error.message || "Server connection error.");
    }
  }
);

export const fetchOverviewStats = createAsyncThunk(
  "urls/fetchOverviewStats",
  async (_, { rejectWithValue }) => {
    try {
      const { response, data } = await apiFetch(`${API_BASE}/stats/overview`);
      if (!response.ok || !data?.success) {
        return rejectWithValue(data?.message || "Failed to fetch overview stats.");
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
    overview: null,
    loading: false,
    syncing: false,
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
        let newItems = [
          action.payload,
          ...state.items.filter((i) => i.shortCode !== action.payload.shortCode),
        ];
        if (!state.isLoggedIn) {
          newItems = newItems.slice(0, 10);
        }
        state.items = newItems;
        saveLinks(state.items, state.isLoggedIn);
      })
      .addCase(shortenUrl.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Bulk Shorten
      .addCase(bulkShortenUrls.fulfilled, (state, action) => {
        const created = action.payload.filter((r) => r.success && r.data).map((r) => r.data);
        if (created.length > 0) {
          const createdCodes = new Set(created.map((c) => c.shortCode));
          state.items = [
            ...created,
            ...state.items.filter((i) => !createdCodes.has(i.shortCode)),
          ];
          saveLinks(state.items, state.isLoggedIn);
        }
      })
      // Update URL (supports renaming shortCode!)
      .addCase(updateUrl.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateUrl.fulfilled, (state, action) => {
        state.loading = false;
        const { oldShortCode, updated } = action.payload;
        state.items = state.items.map((item) =>
          item.shortCode === oldShortCode ? { ...item, ...updated } : item
        );
        if (state.lastCreated?.shortCode === oldShortCode) {
          state.lastCreated = { ...state.lastCreated, ...updated };
        }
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
        if (state.lastCreated?.shortCode === action.payload) {
          state.lastCreated = null;
        }
        saveLinks(state.items, state.isLoggedIn);
      })
      .addCase(deleteUrl.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Batch URLs
      .addCase(fetchBatchUrls.pending, (state) => {
        state.syncing = true;
      })
      .addCase(fetchBatchUrls.fulfilled, (state, action) => {
        state.syncing = false;
        const fetchedMap = new Map(action.payload.map((item) => [item.shortCode, item]));
        if (state.isLoggedIn) {
          const updatedItems = state.items.map((item) =>
            fetchedMap.has(item.shortCode) ? { ...item, ...fetchedMap.get(item.shortCode) } : item
          );
          const existingCodes = new Set(state.items.map((i) => i.shortCode));
          const newItems = action.payload.filter((i) => !existingCodes.has(i.shortCode));
          state.items = [...newItems, ...updatedItems];
        } else {
          state.items = state.items
            .filter((localItem) => fetchedMap.has(localItem.shortCode))
            .map((localItem) => ({ ...localItem, ...fetchedMap.get(localItem.shortCode) }));
        }
        saveLinks(state.items, state.isLoggedIn);
      })
      .addCase(fetchBatchUrls.rejected, (state, action) => {
        state.syncing = false;
        state.error = action.payload;
      })
      // Fetch My Links
      .addCase(fetchMyLinks.pending, (state) => {
        state.syncing = true;
        state.error = null;
      })
      .addCase(fetchMyLinks.fulfilled, (state, action) => {
        state.syncing = false;
        const serverMap = new Map(action.payload.map((item) => [item.shortCode, item]));
        const localFiltered = state.items.filter((item) => !serverMap.has(item.shortCode));
        state.items = [...action.payload, ...localFiltered];
        saveLinks(state.items, state.isLoggedIn);
      })
      .addCase(fetchMyLinks.rejected, (state, action) => {
        state.syncing = false;
        state.error = action.payload;
      })
      // Overview stats
      .addCase(fetchOverviewStats.fulfilled, (state, action) => {
        state.overview = action.payload;
      })
      // Auth integration
      .addCase(checkSession.fulfilled, (state, action) => {
        state.isLoggedIn = Boolean(action.payload);
        if (state.isLoggedIn) {
          saveLinks([], true);
        }
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.isLoggedIn = true;
        saveLinks([], true);
      })
      .addCase(loginUser.fulfilled, (state) => {
        state.isLoggedIn = true;
        saveLinks([], true);
      })
      .addCase(googleLogin.fulfilled, (state) => {
        state.isLoggedIn = true;
        saveLinks([], true);
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.isLoggedIn = false;
        state.items = [];
        state.overview = null;
        state.lastCreated = null;
        saveLinks([], false);
      });
  },
});

export const { clearError, clearLastCreated } = urlSlice.actions;
export default urlSlice.reducer;
