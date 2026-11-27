const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const STREAMS = ['Engineering / Technology', 'Science', 'Commerce / Business', 'Arts / Humanities', 'Law', 'Medicine / Health', 'Design', 'Other'];
const YEARS = ['School (11-12)', '1st', '2nd', '3rd', '4th', '5th', 'Postgraduate', 'Other'];

// Embedded sub-document: the profile lives inside the user (embedding)
const profileSchema = new mongoose.Schema(
  {
    college: { type: String, trim: true, maxlength: 100 },
    stream: { type: String, enum: STREAMS },
    yearOfStudy: { type: String, enum: YEARS },
    country: { type: String, trim: true, maxlength: 60 },
    age: { type: Number, min: 13, max: 70 },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
        id: { type: Number, unique: true, default: () => Date.now() },
    name: { type: String, required: [true, 'Name is required'], trim: true, maxlength: 100 },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true, // creates a unique index
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'],
    },
    password: { type: String, required: [true, 'Password is required'], select: false }, // hidden from queries by default
    role: { type: String, enum: ['student', 'admin'], default: 'student' },
    interests: { type: [String], default: [] },
    profile: { type: profileSchema, default: () => ({}) },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// Mongoose middleware: hash the password before saving, only when it changed
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Instance method: compare a typed password with the stored hash
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

// Virtual: a computed field that is not stored in the database
userSchema.virtual('isAdmin').get(function () {
  return this.role === 'admin';
});

// Never send the password or version key in JSON responses
userSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => {
    delete ret._id;
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);