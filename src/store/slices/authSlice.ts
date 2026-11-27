import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';

import { modoApi, toApiErrorPayload } from '@/services/apiClient';
import { ApiErrorPayload, AuthUserData, GenericRecord } from '@/types/api';
import { clearAuthSession, loadAuthSession, saveAuthSession } from '@/utils/storage';

const OTP_TTL_SECONDS = 600; // 10 minutes as required

export interface AuthState {
  token: string | null;
  user: AuthUserData | null;
  profile: GenericRecord | null;
  challenge: string | null;
  pendingMobile: string | null;
  otpExpiresAt: number | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  loginLoading: boolean;
  verifyLoading: boolean;
  profileLoading: boolean;
  logoutLoading: boolean;
  error: ApiErrorPayload | null;
}

const initialState: AuthState = {
  token: null,
  user: null,
  profile: null,
  challenge: null,
  pendingMobile: null,
  otpExpiresAt: null,
  isAuthenticated: false,
  isHydrated: false,
  loginLoading: false,
  verifyLoading: false,
  profileLoading: false,
  logoutLoading: false,
  error: null,
};

export const hydrateAuth = createAsyncThunk('auth/hydrate', async () => {
  const session = await loadAuthSession();
  return session;
});

export const requestLoginOtp = createAsyncThunk<
  { challenge: string; mobile: string; expiresAt: number; message?: string },
  { mobile: string },
  { rejectValue: ApiErrorPayload }
>('auth/requestLoginOtp', async ({ mobile }, { rejectWithValue }) => {
  try {
    const res = await modoApi.login({ mobile });
    if (!res.challenge) {
      return rejectWithValue({
        status: 422,
        message: res.message || 'Server did not return an OTP challenge.',
      });
    }
    return {
      challenge: res.challenge,
      mobile,
      expiresAt: Date.now() + OTP_TTL_SECONDS * 1000,
      message: res.message,
    };
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const verifyLoginOtp = createAsyncThunk<
  AuthUserData,
  { challenge: string; otp: string },
  { rejectValue: ApiErrorPayload }
>('auth/verifyLoginOtp', async ({ challenge, otp }, { rejectWithValue }) => {
  try {
    const numericOtp = Number(otp);
    const res = await modoApi.verifyOtp({
      challenge,
      otp: Number.isNaN(numericOtp) ? (otp as unknown as number) : numericOtp,
    });
    if (!res?.data?.token) {
      return rejectWithValue({
        status: 422,
        message: res?.message || 'Verification failed. Invalid server response.',
      });
    }
    await saveAuthSession(res.data);
    return res.data;
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const fetchProfile = createAsyncThunk<
  GenericRecord,
  void,
  { rejectValue: ApiErrorPayload }
>('auth/fetchProfile', async (_, { rejectWithValue }) => {
  try {
    const res = await modoApi.getProfile();
    return res;
  } catch (err) {
    return rejectWithValue(toApiErrorPayload(err));
  }
});

export const logoutUser = createAsyncThunk<void, void, { rejectValue: ApiErrorPayload }>(
  'auth/logoutUser',
  async () => {
    try {
      await modoApi.logout();
    } catch {
      // Clear local session even if server token already expired
    } finally {
      await clearAuthSession();
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuthError: (state) => {
      state.error = null;
    },
    forceLocalLogout: (state) => {
      state.token = null;
      state.user = null;
      state.profile = null;
      state.challenge = null;
      state.pendingMobile = null;
      state.otpExpiresAt = null;
      state.isAuthenticated = false;
      state.error = null;
    },
    resetOtpSession: (state) => {
      state.challenge = null;
      state.otpExpiresAt = null;
      state.error = null;
    },
    setOtpError: (state, action: PayloadAction<string>) => {
      state.error = { status: 422, message: action.payload };
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(hydrateAuth.fulfilled, (state, action) => {
        state.isHydrated = true;
        if (action.payload?.token) {
          state.token = action.payload.token;
          state.user = action.payload;
          state.isAuthenticated = true;
        }
      })
      .addCase(hydrateAuth.rejected, (state) => {
        state.isHydrated = true;
      })
      .addCase(requestLoginOtp.pending, (state) => {
        state.loginLoading = true;
        state.error = null;
      })
      .addCase(requestLoginOtp.fulfilled, (state, action) => {
        state.loginLoading = false;
        state.challenge = action.payload.challenge;
        state.pendingMobile = action.payload.mobile;
        state.otpExpiresAt = action.payload.expiresAt;
        state.error = null;
      })
      .addCase(requestLoginOtp.rejected, (state, action) => {
        state.loginLoading = false;
        state.error = action.payload ?? { status: 0, message: 'Failed to send OTP.' };
      })
      .addCase(verifyLoginOtp.pending, (state) => {
        state.verifyLoading = true;
        state.error = null;
      })
      .addCase(verifyLoginOtp.fulfilled, (state, action) => {
        state.verifyLoading = false;
        state.token = action.payload.token;
        state.user = action.payload;
        state.isAuthenticated = true;
        state.challenge = null;
        state.otpExpiresAt = null;
        state.error = null;
      })
      .addCase(verifyLoginOtp.rejected, (state, action) => {
        state.verifyLoading = false;
        state.error = action.payload ?? { status: 422, message: 'Invalid OTP entered.' };
      })
      .addCase(fetchProfile.pending, (state) => {
        state.profileLoading = true;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.profileLoading = false;
        state.profile = action.payload;
      })
      .addCase(fetchProfile.rejected, (state, action) => {
        state.profileLoading = false;
        state.error = action.payload ?? null;
      })
      .addCase(logoutUser.pending, (state) => {
        state.logoutLoading = true;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.logoutLoading = false;
        state.token = null;
        state.user = null;
        state.profile = null;
        state.challenge = null;
        state.pendingMobile = null;
        state.otpExpiresAt = null;
        state.isAuthenticated = false;
        state.error = null;
      })
      .addCase(logoutUser.rejected, (state) => {
        state.logoutLoading = false;
        state.token = null;
        state.user = null;
        state.profile = null;
        state.isAuthenticated = false;
      });
  },
});

export const { clearAuthError, forceLocalLogout, resetOtpSession, setOtpError } = authSlice.actions;
export default authSlice.reducer;
