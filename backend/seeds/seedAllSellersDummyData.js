const path = require('path');
const mongoose = require('mongoose');

require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const connectDB = require('../config/db');
const User = require('../models/User');
const {
  ensureDemoBuyers,
  ensureDummyDataForSeller,
} = require('../utils/seedSellerDummyData');

const run = async () => {
  try {
    await connectDB();

    const buyers = await ensureDemoBuyers();
    const sellers = await User.find({ role: 'seller' }).sort({ createdAt: -1 }).lean();

    console.log(`[Seed:AllSellers] Found ${sellers.length} seller(s) in Admin Vendor Directory.`);
    for (const seller of sellers) {
      // eslint-disable-next-line no-await-in-loop
      const summary = await ensureDummyDataForSeller(seller, buyers);
      console.log(
        `  - ${summary.storeName} (${summary.sellerId}): added ${summary.created.products} products, ${summary.created.orders} orders, ${summary.created.reviews} reviews, ${summary.created.notifications} notifications`
      );
    }

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('[Seed:AllSellers] Error:', error);
    await mongoose.connection.close().catch(() => {});
    process.exit(1);
  }
};

run();
