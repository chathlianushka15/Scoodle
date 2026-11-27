require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../utils/connect');
const db = require('../utils/db');
const User = require('../models/User');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const Response = require('../models/Response');

const toDate = (s) => (s ? new Date(s) : new Date());

// Upsert by numeric id, so running it twice never creates duplicates
async function importFile(Model, file) {
  let rows = [];
  try { rows = await db.read(file); } catch (e) { /* file missing: skip */ }
  await Model.init(); // builds the indexes
  if (rows.length) {
    const ops = rows.map((d) => {
      const doc = { ...d, createdAt: toDate(d.createdAt), updatedAt: toDate(d.updatedAt || d.createdAt) };
      return { replaceOne: { filter: { id: d.id }, replacement: doc, upsert: true } };
    });
    // The native collection is used so stored password hashes are not hashed twice
    await Model.collection.bulkWrite(ops);
  }
  console.log(`${file}: ${rows.length} in JSON, ${await Model.countDocuments()} in MongoDB`);
}

async function run() {
  await connectDB();
  await importFile(User, 'users');
  await importFile(Opportunity, 'opportunities');
  await importFile(Application, 'applications');
  await importFile(Response, 'responses');
  await mongoose.disconnect();
}

run().catch((e) => { console.error(e.message); process.exit(1); });