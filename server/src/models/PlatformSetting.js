import mongoose from 'mongoose';
import { DEFAULT_SUBSCRIPTION_PLANS } from '../config/plans.js';

const planSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, enum: ['free', 'pro', 'agency', 'enterprise'] },
    name: { type: String, required: true, maxlength: 60 },
    priceInrMonthly: { type: Number, required: true, min: 0 },
    priceInrAnnual: { type: Number, default: 0, min: 0 },
    monthlyAnalysesLimit: { type: Number, default: null, min: 0 },
    maxProjects: { type: Number, default: 10, min: 1 },
    features: { type: [String], default: [] },
    active: { type: Boolean, default: true },
  },
  { _id: false }
);

const platformSettingSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    maintenanceMode: { type: Boolean, default: false },
    allowNewRegistrations: { type: Boolean, default: true },
    demoModeEnabled: { type: Boolean, default: true },
    requireTwoFactorForAdmins: { type: Boolean, default: false },
    subscriptionPlans: {
      type: [planSchema],
      default: () =>
        DEFAULT_SUBSCRIPTION_PLANS.map((p) => ({
          key: p.key,
          name: p.name,
          priceInrMonthly: p.priceInrMonthly,
          priceInrAnnual: p.priceInrAnnual,
          monthlyAnalysesLimit: p.monthlyAnalysesLimit,
          maxProjects: p.monthlyAnalysesLimit ?? 9999,
          features: p.features,
          active: p.active,
        })),
    },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const PlatformSetting =
  mongoose.models.PlatformSetting || mongoose.model('PlatformSetting', platformSettingSchema);
