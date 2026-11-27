require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../utils/connect');
const User = require('../models/User');

async function run() {
  await connectDB();
  await User.init(); // makes sure the unique index exists
  try {
    await User.deleteMany({ email: 'model-test@x.com' });

    const u = await User.create({
      name: 'Model Test',
      email: 'MODEL-TEST@x.com', // will be lowercased
      password: 'Test@1234',
      interests: ['hackathon'],
      profile: { college: 'Test College', stream: 'Science', yearOfStudy: '2nd', country: 'India', age: 20 },
    });
    console.log('Created:', u.toJSON());

    const found = await User.findOne({ email: 'model-test@x.com' }).select('+password');
    console.log('Password is hashed in the database:', found.password.startsWith('$2'));
    console.log('Right password matches:', await found.comparePassword('Test@1234'));
    console.log('Wrong password matches:', await found.comparePassword('nope'));

    try {
      await User.create({ name: '', email: 'bad', password: 'x', role: 'god' });
    } catch (e) {
      console.log('Validation caught these fields:', Object.keys(e.errors));
    }

    try {
      await User.create({ name: 'Dup', email: 'model-test@x.com', password: 'Test@1234' });
    } catch (e) {
      console.log('Duplicate email error code:', e.code);
    }
  } finally {
    await User.deleteMany({ email: 'model-test@x.com' });
    await mongoose.disconnect();
  }
}

run().catch((e) => { console.error(e.message); process.exit(1); });