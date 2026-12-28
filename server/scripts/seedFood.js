const mongoose = require('mongoose');
const WorkspaceItemSchema = require('../models/WorkspaceItem');
const data = require('../../docs/research/food-mock.json'); // your Day 2 file

(async () => {
  const tenant = process.argv[2] || 'swiggy';
  const conn = await mongoose.createConnection(
    `${process.env.MONGO_BASE_URI}/tenant_${tenant}`   // match Sufi's naming
  ).asPromise();
  const Item = conn.model('WorkspaceItem', WorkspaceItemSchema);
  await Item.deleteMany({});
  await Item.insertMany(data);
  console.log(`Seeded ${data.length} items for ${tenant}`);
  process.exit(0);
})();