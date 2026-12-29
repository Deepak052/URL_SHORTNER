import {
  registerUserService,
  loginUserService,
  verifyGoogleTokenService,
  updateProfileService,
  signToken,
} from "../services/authService.js";
import { config, getCookieOptions } from "../config/env.js";

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const user = await registerUserService(name, email, password);
    const token = signToken(user.id);

    res.cookie(config.COOKIE_NAME, token, getCookieOptions());
    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      data: user,
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const user = await loginUserService(email, password);
    const token = signToken(user.id);

    res.cookie(config.COOKIE_NAME, token, getCookieOptions());
    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: user,
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const googleAuth = async (req, res, next) => {
  try {
    const { credential } = req.body;
    const user = await verifyGoogleTokenService(credential);
    const token = signToken(user.id);

    res.cookie(config.COOKIE_NAME, token, getCookieOptions());
    return res.status(200).json({
      success: true,
      message: "Google login successful.",
      data: user,
      token,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const { maxAge, ...clearOpts } = getCookieOptions();
    res.clearCookie(config.COOKIE_NAME, clearOpts);
    return res.status(200).json({
      success: true,
      message: "Logged out successfully.",
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(200).json({
        success: true,
        data: null,
      });
    }
    return res.status(200).json({
      success: true,
      data: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        avatar: req.user.avatar,
        hasPassword: Boolean(req.user.password),
        createdAt: req.user.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req, res, next) => {
  try {
    const { name, currentPassword, newPassword } = req.body;
    const updatedUser = await updateProfileService(req.user.id, {
      name,
      currentPassword,
      newPassword,
    });
    return res.status(200).json({
      success: true,
      message: "Profile updated successfully.",
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};
