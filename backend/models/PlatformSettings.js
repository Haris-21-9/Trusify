const mongoose = require('mongoose');

const platformSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'GLOBAL_SETTINGS',
      unique: true,
    },
    platformName: {
      type: String,
      default: 'Trusify',
      trim: true,
    },
    brandLogoUrl: {
      type: String,
      default: '',
      trim: true,
    },
    browserTabTitle: {
      type: String,
      default: 'Trusify — Super Admin Command Center',
      trim: true,
    },
    supportEmail: {
      type: String,
      default: 'support@trusify.pk',
      trim: true,
      lowercase: true,
    },
    currency: {
      type: String,
      default: 'PKR',
      trim: true,
    },
    storefrontStatus: {
      type: String,
      enum: ['Live', 'Maintenance'],
      default: 'Live',
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    defaultCommissionRate: {
      type: Number,
      default: 10,
      min: 0,
      max: 50,
    },
    minPayoutThreshold: {
      type: Number,
      default: 5000,
      min: 0,
    },
    monthlyPayoutDay: {
      type: Number,
      default: 1,
      min: 1,
      max: 28,
    },
    aiAutoFlagEnabled: {
      type: Boolean,
      default: true,
    },
    aiSentimentThreshold: {
      type: Number,
      default: 65,
      min: 0,
      max: 100,
    },
    activeCouriers: {
      type: [String],
      default: ['TCS', 'Leopards', 'PostEx'],
    },
    codEnabled: {
      type: Boolean,
      default: true,
    },
    onlinePaymentEnabled: {
      type: Boolean,
      default: true,
    },
    requireAdmin2FA: {
      type: Boolean,
      default: false,
    },
    enforceBuyerWhatsapp2FA: {
      type: Boolean,
      default: true,
    },
    enforceSellerWhatsapp2FA: {
      type: Boolean,
      default: true,
    },
    sessionTimeoutMinutes: {
      type: Number,
      default: 120,
      min: 15,
      max: 1440,
    },
    tcsConfig: {
      env: {
        type: String,
        enum: ['sandbox', 'production'],
        default: 'sandbox',
      },
      clientId: { type: String, trim: true, default: '' },
      clientSecret: { type: String, trim: true, default: '' },
      username: { type: String, trim: true, default: '' },
      password: { type: String, trim: true, default: '' },
      accountNo: { type: String, trim: true, default: '' },
      shipperName: { type: String, trim: true, default: 'Trusify Marketplace' },
      shipperCityCode: { type: String, trim: true, uppercase: true, default: 'LHE' },
      shipperCityName: { type: String, trim: true, default: 'Lahore' },
      shipperAddress: {
        type: String,
        trim: true,
        default: 'Trusify Fulfillment Hub, Gulberg III, Lahore',
      },
      shipperMobile: { type: String, trim: true, default: '03001234567' },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PlatformSettings', platformSettingsSchema);
