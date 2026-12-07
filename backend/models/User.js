const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: 5,
      select: false,
    },
    role: {
      type: String,
      enum: ['customer', 'seller', 'admin'],
      default: 'customer',
      index: true,
    },
    adminUserId: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
      unique: true,
    },
    avatarUrl: {
      type: String,
      trim: true,
      default: '',
    },
    tagline: {
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    isWhatsAppVerified: {
      type: Boolean,
      default: false,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    signupOtpCode: {
      type: String,
      default: null,
      select: false,
    },
    signupOtpExpires: {
      type: Date,
      default: null,
    },
    signupOtpLastSentAt: {
      type: Date,
      default: null,
    },
    whatsappNumber: {
      type: String,
      trim: true,
      default: '',
    },
    whatsappOtpCode: {
      type: String,
      default: null,
      select: false,
    },
    whatsappOtpExpiresAt: {
      type: Date,
      default: null,
    },
    whatsappOtpLastSentAt: {
      type: Date,
      default: null,
    },
    login2FaOtpCode: {
      type: String,
      default: null,
      select: false,
    },
    login2FaOtpExpires: {
      type: Date,
      default: null,
    },
    login2FaOtpLastSentAt: {
      type: Date,
      default: null,
    },
    last2FaVerifiedAt: {
      type: Date,
      default: null,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
    address: {
      fullName: { type: String, trim: true, default: '' },
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: 'Lahore' },
      province: { type: String, trim: true, default: 'Punjab' },
      postalCode: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: 'Pakistan' },
      phone: { type: String, trim: true, default: '' },
    },
    billingAddress: {
      fullName: { type: String, trim: true, default: '' },
      street: { type: String, trim: true, default: '' },
      city: { type: String, trim: true, default: '' },
      province: { type: String, trim: true, default: '' },
      postalCode: { type: String, trim: true, default: '' },
      country: { type: String, trim: true, default: 'Pakistan' },
      phone: { type: String, trim: true, default: '' },
    },
    marketingEmails: {
      type: Boolean,
      default: false,
    },
    paymentPreferences: {
      defaultMethod: {
        type: String,
        enum: ['COD', 'Card', 'Escrow Pay'],
        default: 'COD',
      },
      savedNote: { type: String, trim: true, default: '' },
    },
    walletBalance: {
      type: Number,
      default: 0,
      min: 0,
    },
    followedStores: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    // Customer-specific metric tracking cumulative savings across orders
    estimatedSavings: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Seller-specific attributes
    vendorUserId: {
      type: String,
      trim: true,
      uppercase: true,
      sparse: true,
      unique: true,
    },
    issuedPassword: {
      type: String,
      default: '',
      select: false,
    },
    passwordLastResetAt: {
      type: Date,
      default: null,
    },
    passwordResetBy: {
      type: String,
      enum: ['admin', 'seller', null],
      default: null,
    },
    storeName: {
      type: String,
      trim: true,
      default: '',
    },
    storeCode: {
      type: String,
      trim: true,
      default: '',
    },
    categoryFocus: {
      type: String,
      trim: true,
      default: '',
    },
    storeStatus: {
      type: String,
      enum: ['Pending', 'Active', 'Suspended', 'Flagged'],
      default: function () {
        return this.role === 'seller' ? 'Pending' : 'Active';
      },
    },
    isFlagged: {
      type: Boolean,
      default: false,
    },
    flagReason: {
      type: String,
      default: '',
    },
    commissionRate: {
      type: Number,
      default: 0.10,
      min: 0,
      max: 0.5,
    },
    sentimentScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    aiTrustScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    payoutMethod: {
      type: String,
      default: 'Bank Transfer (IBFT)',
    },
    tcsCostCenterCode: {
      type: String,
      trim: true,
      default: '',
    },
    pickupCityCode: {
      type: String,
      trim: true,
      uppercase: true,
      default: 'LHE',
    },
    pickupCityName: {
      type: String,
      trim: true,
      default: 'Lahore',
    },
    pickupAddress: {
      type: String,
      trim: true,
      default: '',
    },
    returnAddress: {
      type: String,
      trim: true,
      default: '',
    },
    pickupMobile: {
      type: String,
      trim: true,
      default: '',
    },
    loginCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    sellerBrowserTabTitle: {
      type: String,
      trim: true,
      default: '',
    },
    sellerSidebarBrandName: {
      type: String,
      trim: true,
      default: '',
    },
    sellerBrandLogoUrl: {
      type: String,
      trim: true,
      default: '',
    },
    storeSettings: {
      isStoreOpen: { type: Boolean, default: true },
      lowStockThreshold: { type: Number, default: 5, min: 1, max: 100 },
      autoReplyEnabled: { type: Boolean, default: false },
      returnPolicyDays: { type: Number, enum: [7, 14], default: 14 },
      defaultCourier: {
        type: String,
        enum: ['TCS Express', 'Leopards Courier', 'PostEx', 'DHL'],
        default: 'TCS Express',
      },
      storeDescription: { type: String, trim: true, default: '' },
      pickupAddress: { type: String, trim: true, default: '' },
      brandName: { type: String, trim: true, default: 'Trusify' },
      brandLogo: { type: String, trim: true, default: '' },
      alertPrefs: {
        newSubOrderAlerts: { type: Boolean, default: true },
        lowStockAlerts: { type: Boolean, default: true },
        negativeReviewAlerts: { type: Boolean, default: true },
      },
    },
    sellerPageTheme: {
      sidebarStyleMode: { type: String, enum: ['light', 'dark'], default: 'light' },
      sidebarBg: { type: String, default: '#FFFFFF' },
      sidebarBorder: { type: String, default: '#E2E8F0' },
      sidebarAccentColor: { type: String, default: '#FF5A1F' },
      sidebarActiveSoft: { type: String, default: '#FFF7ED' },
      navbarBg: { type: String, default: '#FFFFFF' },
      navbarBorder: { type: String, default: '#E2E8F0' },
      cardSurface: { type: String, default: '#FFFFFF' },
      cardBorder: { type: String, default: '#E2E8F0' },
      canvasBg: { type: String, default: '#F8FAFC' },
      graphPrimary: { type: String, default: '#FF5A1F' },
      graphSecondary: { type: String, default: '#10B981' },
      cornerRadius: {
        type: String,
        enum: ['4px', '8px', '12px', '16px', '20px'],
        default: '12px',
      },
      themeMode: {
        type: String,
        enum: ['light', 'dark', 'system'],
        default: 'light',
      },
      smoothAnimations: { type: Boolean, default: true },
      presetId: { type: String, default: 'trusify-classic' },
    },
    isSeeded: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);
