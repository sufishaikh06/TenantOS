const mongoose = require('mongoose');

async function connectMasterDb() {
  const uri = process.env.MASTER_DB_URI;

  if (!uri) {
    throw new Error('MASTER_DB_URI is not configured');
  }

  await mongoose.connect(uri);
  console.log('Connected to MasterDB');
  return mongoose.connection;
}

module.exports = connectMasterDb;
