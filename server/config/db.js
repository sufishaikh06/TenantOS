const mongoose = require('mongoose');

const connectMasterDB = async () => {
  const masterUri = process.env.MASTER_DB_URI;

  if (!masterUri) {
    console.error('Fatal Error: MASTER_DB_URI is not defined in environment variables.');
    process.exit(1);
  }

  mongoose.connection.on('connected', () => {
    console.log('MasterDB connected successfully.');
  });

  mongoose.connection.on('error', (err) => {
    console.error(`MasterDB runtime connection error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('MasterDB disconnected.');
  });

  try {
    await mongoose.connect(masterUri, {
      serverSelectionTimeoutMS: 5000,
    });
  } catch (error) {
    console.error(`MasterDB initial connection failed: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectMasterDB;
