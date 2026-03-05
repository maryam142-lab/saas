import crypto from "crypto";
import mongoose from "mongoose";
import Tenant from "../models/Tenant.js";
import User from "../models/User.js";
import Invite from "../models/Invite.js";
import RefreshToken from "../models/RefreshToken.js";
import generateToken from "../utils/generateToken.js";
import { sendError, sendSuccess } from "../utils/apiResponse.js";
import { sendInviteEmail } from "../services/email.service.js";
import { writeAuditLog } from "../services/audit.service.js";

const isProduction = process.env.NODE_ENV === "production";
const cookieSameSite = isProduction ? "none" : "lax";

const accessCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: cookieSameSite,
  maxAge: 1000 * 60 * 15,
};

const refreshCookieOptions = {
  httpOnly: true,
  secure: isProduction,
  sameSite: cookieSameSite,
  maxAge: 1000 * 60 * 60 * 24 * 30,
};

const hashToken = (value) => crypto.createHash("sha256").update(value).digest("hex");
const createRefreshTokenValue = () => crypto.randomBytes(48).toString("hex");
const normalizePlan = (plan) => (plan === "basic" ? "free" : plan);

const clearAuthCookies = (res) => {
  res.clearCookie("accessToken", accessCookieOptions);
  res.clearCookie("refreshToken", refreshCookieOptions);
};

const revokeAllUserTokens = async (userId, reason = "security_event") => {
  await RefreshToken.updateMany(
    { userId, revoked: false, deletedAt: null },
    { $set: { revoked: true, replacedByToken: reason } }
  );
};

const issueAuthCookies = async ({ res, userId, ip, session = null }) => {
  const accessToken = generateToken(userId);
  const refreshTokenRaw = createRefreshTokenValue();
  const refreshTokenHash = hashToken(refreshTokenRaw);
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 30);

  await RefreshToken.create(
    [
      {
        userId,
        token: refreshTokenHash,
        expiresAt,
        revoked: false,
        createdByIp: ip || null,
      },
    ],
    session ? { session } : undefined
  );

  res.cookie("accessToken", accessToken, accessCookieOptions);
  res.cookie("refreshToken", refreshTokenRaw, refreshCookieOptions);
};

export const register = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const { name, email, password, businessName, category, subscriptionPlan } = req.body;

    const existing = await User.findOne({ email, deletedAt: null });
    if (existing) {
      return sendError(res, { statusCode: 409, message: "Email already in use" });
    }

    let tenant;
    let user;

    await session.withTransaction(async () => {
      tenant = await Tenant.create(
        [{ businessName, category, subscriptionPlan: normalizePlan(subscriptionPlan) || "free" }],
        { session }
      ).then((docs) => docs[0]);

      user = await User.create(
        [
          {
            name,
            email,
            password,
            role: "admin",
            tenantId: tenant._id,
          },
        ],
        { session }
      ).then((docs) => docs[0]);

      await issueAuthCookies({ res, userId: user._id, ip: req.ip, session });

      await writeAuditLog({
        tenantId: tenant._id,
        userId: user._id,
        action: "tenant_registered",
        targetId: tenant._id,
        details: { email: user.email, subscriptionPlan: tenant.subscriptionPlan },
        session,
        req,
      });
    });

    return sendSuccess(res, {
      statusCode: 201,
      data: {
        message: "Registration successful",
        tenant: {
          id: tenant._id,
          businessName: tenant.businessName,
          category: tenant.category,
          subscriptionPlan: tenant.subscriptionPlan,
        },
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
        },
      },
    });
  } catch (error) {
    return next(error);
  } finally {
    session.endSession();
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email, deletedAt: null }).select("+password");
    if (!user) {
      return sendError(res, { statusCode: 401, message: "Invalid credentials" });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return sendError(res, { statusCode: 401, message: "Invalid credentials" });
    }

    await issueAuthCookies({ res, userId: user._id, ip: req.ip });

    await writeAuditLog({
      tenantId: user.tenantId,
      userId: user._id,
      action: "login_success",
      details: { ip: req.ip },
      req,
    });

    return sendSuccess(res, {
      data: {
        message: "Login successful",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const refresh = async (req, res, next) => {
  try {
    const refreshRaw = req.cookies?.refreshToken;

    if (!refreshRaw) {
      return sendError(res, { statusCode: 401, message: "Refresh token missing" });
    }

    const refreshHash = hashToken(refreshRaw);

    const stored = await RefreshToken.findOne({
      token: refreshHash,
      revoked: false,
      deletedAt: null,
    });

    if (!stored) {
      const reused = await RefreshToken.findOne({ token: refreshHash, deletedAt: null });
      if (reused?.userId) {
        await revokeAllUserTokens(reused.userId, "refresh_token_reuse");
      }
      clearAuthCookies(res);
      return sendError(res, { statusCode: 401, message: "Invalid refresh token" });
    }

    if (stored.expiresAt <= new Date()) {
      stored.revoked = true;
      stored.replacedByToken = "expired";
      await stored.save();
      clearAuthCookies(res);
      return sendError(res, { statusCode: 401, message: "Refresh token expired" });
    }

    const user = await User.findOne({ _id: stored.userId, deletedAt: null });
    if (!user) {
      return sendError(res, { statusCode: 401, message: "User not found" });
    }

    const newRefreshRaw = createRefreshTokenValue();
    const newRefreshHash = hashToken(newRefreshRaw);

    stored.revoked = true;
    stored.replacedByToken = newRefreshHash;
    await stored.save();

    await RefreshToken.create({
      userId: user._id,
      token: newRefreshHash,
      expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      revoked: false,
      createdByIp: req.ip || null,
    });

    const accessToken = generateToken(user._id);
    res.cookie("accessToken", accessToken, accessCookieOptions);
    res.cookie("refreshToken", newRefreshRaw, refreshCookieOptions);

    return sendSuccess(res, { data: { message: "Token refreshed" } });
  } catch (error) {
    return next(error);
  }
};

export const revoke = async (req, res, next) => {
  try {
    const requestedToken = req.body?.token;
    const requestedUserId = req.body?.userId;
    const currentRefreshRaw = req.cookies?.refreshToken;

    if (requestedUserId) {
      await revokeAllUserTokens(requestedUserId, "admin_revoke_all");
    } else if (requestedToken) {
      await RefreshToken.updateOne(
        { token: hashToken(requestedToken), revoked: false, deletedAt: null },
        { $set: { revoked: true, replacedByToken: "admin_revoke_token" } }
      );
    } else if (currentRefreshRaw) {
      await RefreshToken.updateOne(
        { token: hashToken(currentRefreshRaw), revoked: false, deletedAt: null },
        { $set: { revoked: true, replacedByToken: "admin_revoke_current" } }
      );
    }

    clearAuthCookies(res);
    return sendSuccess(res, { data: { message: "Token revoked" } });
  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    const refreshRaw = req.cookies?.refreshToken;
    if (refreshRaw) {
      await RefreshToken.updateOne(
        { token: hashToken(refreshRaw), revoked: false, deletedAt: null },
        { $set: { revoked: true, replacedByToken: "logout" } }
      );
    }

    clearAuthCookies(res);
    return sendSuccess(res, { data: { message: "Logout successful" } });
  } catch (error) {
    return next(error);
  }
};

export const getMe = async (req, res) => {
  return sendSuccess(res, {
    data: {
      user: {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
        role: req.user.role,
        tenantId: req.user.tenantId,
      },
    },
  });
};

export const updateMe = async (req, res, next) => {
  try {
    const existingUser = await User.findOne({
      email: req.body.email,
      deletedAt: null,
      _id: { $ne: req.user.id },
    });

    if (existingUser) {
      return sendError(res, { statusCode: 409, message: "Email already in use" });
    }

    const user = await User.findOne({
      _id: req.user.id,
      tenantId: req.user.tenantId,
      deletedAt: null,
    });

    if (!user) {
      return sendError(res, { statusCode: 404, message: "User not found" });
    }

    const before = { name: user.name, email: user.email };
    user.name = req.body.name;
    user.email = req.body.email;
    await user.save();

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "profile_updated",
      targetId: user._id,
      details: { before, after: { name: user.name, email: user.email } },
      req,
    });

    return sendSuccess(res, {
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const changePassword = async (req, res, next) => {
  try {
    const user = await User.findOne({
      _id: req.user.id,
      tenantId: req.user.tenantId,
      deletedAt: null,
    }).select("+password");

    if (!user) {
      return sendError(res, { statusCode: 404, message: "User not found" });
    }

    const isMatch = await user.comparePassword(req.body.currentPassword);
    if (!isMatch) {
      return sendError(res, { statusCode: 400, message: "Current password is incorrect" });
    }

    user.password = req.body.newPassword;
    await user.save();

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "password_changed",
      targetId: user._id,
      req,
    });

    return sendSuccess(res, { data: { message: "Password updated successfully" } });
  } catch (error) {
    return next(error);
  }
};

export const createInvite = async (req, res, next) => {
  try {
    const { email, role } = req.body;

    const existingUser = await User.findOne({ email, deletedAt: null, tenantId: req.user.tenantId });
    if (existingUser) {
      return sendError(res, { statusCode: 409, message: "User already exists in this tenant" });
    }

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 48);

    const invite = await Invite.create({
      email,
      tenantId: req.user.tenantId,
      role,
      token,
      expiresAt,
      used: false,
    });

    const tenant = await Tenant.findOne({ _id: req.user.tenantId, deletedAt: null });
    const frontendBase = process.env.FRONTEND_URL || "http://localhost:5173";
    const inviteLink = `${frontendBase}/invite?token=${token}`;

    await sendInviteEmail({ to: email, inviteLink, businessName: tenant?.businessName || "your business" });

    await writeAuditLog({
      tenantId: req.user.tenantId,
      userId: req.user.id,
      action: "invite_created",
      targetId: invite._id,
      details: { email, role, expiresAt },
      req,
    });

    return sendSuccess(res, {
      statusCode: 201,
      data: {
        message: "Invite created",
        inviteId: invite._id,
        expiresAt,
        ...(isProduction ? {} : { inviteLink }),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const acceptInvite = async (req, res, next) => {
  const session = await mongoose.startSession();

  try {
    const { token, name, password } = req.body;
    let user = null;

    await session.withTransaction(async () => {
      const invite = await Invite.findOne({
        token,
        used: false,
        deletedAt: null,
        expiresAt: { $gt: new Date() },
      }).session(session);

      if (!invite) {
        const err = new Error("Invite token is invalid or expired");
        err.statusCode = 400;
        throw err;
      }

      const existingUser = await User.findOne({ email: invite.email, deletedAt: null }).session(session);
      if (existingUser) {
        const err = new Error("User already exists");
        err.statusCode = 409;
        throw err;
      }

      user = await User.create(
        [
          {
            name,
            email: invite.email,
            password,
            role: invite.role,
            tenantId: invite.tenantId,
          },
        ],
        { session }
      ).then((docs) => docs[0]);

      invite.used = true;
      await invite.save({ session });

      await issueAuthCookies({ res, userId: user._id, ip: req.ip, session });

      await writeAuditLog({
        tenantId: invite.tenantId,
        userId: user._id,
        action: "invite_accepted",
        targetId: user._id,
        details: { email: user.email, role: user.role },
        session,
        req,
      });
    });

    return sendSuccess(res, {
      statusCode: 201,
      data: {
        message: "Invite accepted",
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          tenantId: user.tenantId,
        },
      },
    });
  } catch (error) {
    return next(error);
  } finally {
    session.endSession();
  }
};
