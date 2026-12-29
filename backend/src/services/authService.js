import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { User } from "../models/userModel.js";
import { AppError } from "../middleware/errorHandler.js";
import { config } from "../config/env.js";
import { hashPassword, verifyPassword } from "../utils/crypto.js";

let googleClient = null;
let cachedClientId = null;

const getGoogleClient = () => {
  const clientId = config.GOOGLE_CLIENT_ID;
  if (!clientId) {
    throw new AppError(
      "Google authentication is currently unconfigured on the server.",
      501
    );
  }
  if (!googleClient || cachedClientId !== clientId) {
    googleClient = new OAuth2Client(clientId);
    cachedClientId = clientId;
  }
  return { client: googleClient, clientId };
};

export const signToken = (userId) => {
  return jwt.sign({ id: userId }, config.JWT_SECRET, { expiresIn: "7d" });
};

const formatUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  avatar: user.avatar || null,
  hasPassword: Boolean(user.password),
  createdAt: user.createdAt,
});

export const registerUserService = async (name, email, password) => {
  if (!name?.trim() || !email?.trim() || !password) {
    throw new AppError("Name, email, and password are required.", 400);
  }

  if (password.length < 6) {
    throw new AppError("Password must be at least 6 characters long.", 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const hashedPassword = hashPassword(password);
  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
  });

  return formatUser(user);
};

export const loginUserService = async (email, password) => {
  if (!email?.trim() || !password) {
    throw new AppError("Email and password are required.", 400);
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail });
  if (!user || !user.password) {
    throw new AppError("Invalid email or password.", 401);
  }

  const valid = verifyPassword(password, user.password);
  if (!valid) {
    throw new AppError("Invalid email or password.", 401);
  }

  // Upgrade legacy SHA-256 hash to salted scrypt transparently
  if (!user.password.startsWith("scrypt$")) {
    user.password = hashPassword(password);
    await user.save();
  }

  return formatUser(user);
};

export const verifyGoogleTokenService = async (idToken) => {
  if (!idToken) {
    throw new AppError("Google token is required.", 400);
  }

  const { client, clientId } = getGoogleClient();

  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: clientId,
    });
    const payload = ticket.getPayload();

    if (!payload || !payload.email) {
      throw new AppError("Failed to retrieve user email from Google token.", 400);
    }

    const normalizedEmail = payload.email.toLowerCase();
    let user = await User.findOne({
      $or: [{ googleId: payload.sub }, { email: normalizedEmail }],
    });

    if (!user) {
      user = await User.create({
        name: payload.name || "Google User",
        email: normalizedEmail,
        avatar: payload.picture || null,
        googleId: payload.sub,
      });
    } else {
      let changed = false;
      if (!user.googleId) {
        user.googleId = payload.sub;
        changed = true;
      }
      if (payload.picture && user.avatar !== payload.picture) {
        user.avatar = payload.picture;
        changed = true;
      }
      if (changed) {
        await user.save();
      }
    }

    return formatUser(user);
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(error.message || "Google authentication failed.", 401);
  }
};

export const updateProfileService = async (userId, { name, currentPassword, newPassword }) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found.", 404);
  }

  if (typeof name === "string") {
    const trimmed = name.trim();
    if (!trimmed) {
      throw new AppError("Name cannot be empty.", 400);
    }
    user.name = trimmed;
  }

  if (newPassword) {
    if (newPassword.length < 6) {
      throw new AppError("New password must be at least 6 characters long.", 400);
    }
    if (user.password) {
      if (!currentPassword || !verifyPassword(currentPassword, user.password)) {
        throw new AppError("Current password is incorrect.", 401);
      }
    }
    user.password = hashPassword(newPassword);
  }

  await user.save();
  return formatUser(user);
};
