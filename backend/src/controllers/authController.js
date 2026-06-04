import {
  registerUserService,
  loginUserService,
  verifyGoogleTokenService,
  signToken,
} from "../services/authService.js";

const COOKIE_NAME = "token";
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
};

export const register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;
    const user = await registerUserService(name, email, password);
    const token = signToken(user.id);

    res.cookie(COOKIE_NAME, token, cookieOptions);
    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      data: user,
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

    res.cookie(COOKIE_NAME, token, cookieOptions);
    return res.status(200).json({
      success: true,
      message: "Login successful.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const googleAuth = async (req, res, next) => {
  try {
    const { credential } = req.body; // credential JWT from Google GSI
    const user = await verifyGoogleTokenService(credential);
    const token = signToken(user.id);

    res.cookie(COOKIE_NAME, token, cookieOptions);
    return res.status(200).json({
      success: true,
      message: "Google login successful.",
      data: user,
    });
  } catch (error) {
    next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    res.clearCookie(COOKIE_NAME, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });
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
    // req.user is populated by optionalAuth/requireAuth middleware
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
      },
    });
  } catch (error) {
    next(error);
  }
};
