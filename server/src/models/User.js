import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const otpSchema = new mongoose.Schema(
  {
    codeHash: { type: String, default: null, select: false },
    channel: { type: String, enum: ['email', 'sms', 'whatsapp'], default: 'email' },
    destination: { type: String, default: null, select: false },
    expiresAt: { type: Date, default: null },
    attempts: { type: Number, default: 0 },
    lastSentAt: { type: Date, default: null },
  },
  { _id: false }
);

const passwordResetSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, default: null, select: false },
    expiresAt: { type: Date, default: null },
    requestedAt: { type: Date, default: null },
  },
  { _id: false }
);

const recoveryCodeSchema = new mongoose.Schema(
  {
    codeHash: { type: String, required: true },
    usedAt: { type: Date, default: null },
  },
  { _id: false }
);

const twoFactorSchema = new mongoose.Schema(
  {
    enabled: { type: Boolean, default: false },
    pendingSecretEnc: { type: String, default: null, select: false },
    secretEnc: { type: String, default: null, select: false },
    enabledAt: { type: Date, default: null },
    recoveryCodes: { type: [recoveryCodeSchema], default: [], select: false },
  },
  { _id: false }
);

const sessionEntrySchema = new mongoose.Schema(
  {
    jti: { type: String, required: true },
    ip: { type: String, default: null, maxlength: 64 },
    userAgent: { type: String, default: null, maxlength: 256 },
    createdAt: { type: Date, default: Date.now },
    lastSeenAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, default: null },
  },
  { _id: false }
);

const subscriptionSchema = new mongoose.Schema(
  {
    plan: { type: String, enum: ['free', 'pro', 'agency', 'enterprise'], default: 'free' },
    billingCycle: { type: String, enum: ['monthly', 'annual'], default: 'monthly' },
    status: {
      type: String,
      enum: ['active', 'trialing', 'canceled', 'expired'],
      default: 'active',
    },
    currentPeriodStart: { type: Date, default: Date.now },
    currentPeriodEnd: { type: Date, default: null },
    canceledAt: { type: Date, default: null },
    cancelAtPeriodEnd: { type: Boolean, default: false },
    updatedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const usageSchema = new mongoose.Schema(
  {
    periodKey: { type: String, default: () => new Date().toISOString().slice(0, 7) },
    analysesUsed: { type: Number, default: 0, min: 0 },
    lastResetAt: { type: Date, default: Date.now },
    featureUsage: {
      requirementClassification: { type: Number, default: 0 },
      assumptionSimulator: { type: Number, default: 0 },
      costEstimation: { type: Number, default: 0 },
      roadmap: { type: Number, default: 0 },
      readiness: { type: Number, default: 0 },
      finalReport: { type: Number, default: 0 },
    },
  },
  { _id: false }
);

const authMetadataSchema = new mongoose.Schema(
  {
    lastLoginAt: { type: Date, default: null },
    lastLoginIp: { type: String, default: null, maxlength: 64 },
    lastLoginUserAgent: { type: String, default: null, maxlength: 256 },
    lastLogoutAt: { type: Date, default: null },
    passwordChangedAt: { type: Date, default: null },
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockUntil: { type: Date, default: null },
    loginCount: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      default: null,
      trim: true,
      maxlength: 20,
    },
    passwordHash: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
    accountStatus: {
      type: String,
      enum: ['pending_verification', 'active', 'suspended', 'deactivated'],
      default: 'pending_verification',
    },
    termsAccepted: {
      type: Boolean,
      required: [true, 'You must accept the Terms and Privacy Policy'],
      default: false,
    },
    termsAcceptedAt: {
      type: Date,
      default: null,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    emailVerifiedAt: {
      type: Date,
      default: null,
    },
    otp: {
      type: otpSchema,
      default: () => ({}),
    },
    passwordReset: {
      type: passwordResetSchema,
      default: () => ({}),
    },
    tokenVersion: {
      type: Number,
      default: 0,
    },
    profileCompleted: {
      type: Boolean,
      default: false,
    },
    lastLoginAt: {
      type: Date,
      default: null,
    },
    authMetadata: {
      type: authMetadataSchema,
      default: () => ({}),
    },
    subscription: {
      type: subscriptionSchema,
      default: () => ({}),
    },
    usage: {
      type: usageSchema,
      default: () => ({}),
    },
    twoFactor: {
      type: twoFactorSchema,
      default: () => ({}),
    },
    activeSessions: {
      type: [sessionEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        delete ret.passwordHash;
        delete ret.otp;
        delete ret.passwordReset;
        delete ret.tokenVersion;
        if (ret.twoFactor) {
          const codes = Array.isArray(ret.twoFactor.recoveryCodes)
            ? ret.twoFactor.recoveryCodes
            : undefined;
          ret.twoFactor = {
            enabled: Boolean(ret.twoFactor.enabled),
            enabledAt: ret.twoFactor.enabledAt || null,
            ...(codes
              ? { recoveryCodesRemaining: codes.filter((c) => !c.usedAt).length }
              : {}),
          };
        } else {
          ret.twoFactor = { enabled: false, enabledAt: null };
        }
        ret.activeSessionCount = Array.isArray(ret.activeSessions) ? ret.activeSessions.length : 0;
        delete ret.activeSessions;
        if (ret.authMetadata) {
          ret.authMetadata = {
            lastLoginAt: ret.authMetadata.lastLoginAt || ret.lastLoginAt || null,
            lastLogoutAt: ret.authMetadata.lastLogoutAt || null,
            passwordChangedAt: ret.authMetadata.passwordChangedAt || null,
            loginCount: ret.authMetadata.loginCount ?? 0,
          };
        }
        return ret;
      },
    },
  }
);

// Explicit indexes for fast, safe lookups (email unique index is declared on the field above)
userSchema.index({ accountStatus: 1, createdAt: -1 });
userSchema.index({ role: 1 });
userSchema.index({ 'passwordReset.tokenHash': 1 }, { sparse: true });

userSchema.methods.isAccountLocked = function isAccountLocked() {
  if (!this.authMetadata?.lockUntil) return false;
  return new Date(this.authMetadata.lockUntil).getTime() > Date.now();
};

userSchema.methods.comparePassword = async function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.passwordHash);
};

userSchema.statics.hashPassword = async function hashPassword(plainPassword) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plainPassword, salt);
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);
