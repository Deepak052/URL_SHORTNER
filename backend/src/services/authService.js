import jwt from "jsonwebtoken";
import crypto from "crypto";
import { OAuth2Client } from "google-auth-library";
import { User } from "../models/userModel.js";
import { AppError } from "../middleware/errorHandler.js";

const JWT_SECRET = process.env.JWT_SECRET || "trimly_secret_jwt_key_123";
const SALT = process.env.IP_SALT || "url_shortener_secret_salt_123";
let googleClient = null;

const getGoogleClient = () => {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) {
    console.warn("[Auth Service] GOOGLE_CLIENT_ID is not configured in .env!");
    throw new AppError("Google authentication is currently unconfigured on the server.", 501);
  }
  if (!googleClient) {
    googleClient = new OAuth2Client(clientId);
  }
  return { client: googleClient, clientId };
};

function hashPassword(password) {
  if (!password) return null;
  return crypto.createHash("sha256").update(password + SALT).digest("hex");
}

export const signToken = (userId) => {
  return jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: "7d" });
};

export const registerUserService = async (name, email, password) => {
  if (!name || !email || !password) {
    throw new AppError("Name, email, and password are required.", 400);
  }

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const hashedPassword = hashPassword(password);
  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  return {
    id: user._id,
    name: user.name,
    email: user.email,
  };
};

export const loginUserService = async (email, password) => {
  if (!email || !password) {
    throw new AppError("Email and password are required.", 400);
  }

  const user = await User.findOne({ email });
  if (!user || !user.password) {
    // If user has no password, they signed up with Google OAuth
    throw new AppError("Invalid email or password.", 401);
  }

  const hashedPassword = hashPassword(password);
  if (user.password !== hashedPassword) {
    throw new AppError("Invalid email or password.", 401);
  }

  return {
    id: user._id,
    name: user.name,
    email: user.email,
    avatar: user.avatar,
  };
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
    const payload = ticket.getPayload(); // { email, name, picture, sub: googleId }
    
    if (!payload || !payload.email) {
      throw new AppError("Failed to retrieve user email from Google token.", 400);
    }

    // Find or create the user linked to this Google ID
    let user = await User.findOne({ 
      $or: [
        { googleId: payload.sub }, 
        { email: payload.email }
      ] 
    });

    if (!user) {
      user = await User.create({
        name: payload.name || "Google User",
        email: payload.email,
        avatar: payload.picture || null,
        googleId: payload.sub,
      });
    } else {
      // Update Google details if they changed or were missing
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

    return {
      id: user._id,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
    };
  } catch (error) {
    throw new AppError(error.message || "Google authentication failed.", 401);
  }
};
