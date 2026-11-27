const mongoose = require('mongoose');

const TYPES = ['hackathon', 'competition', 'webinar', 'conference', 'government', 'funding', 'scholarship'];

// Embedded: the application form lives inside the opportunity
const questionSchema = new mongoose.Schema(
  {
    id: String,
    label: { type: String, required: true, trim: true },
    type: { type: String, enum: ['text', 'textarea', 'select'], required: true },
    required: { type: Boolean, default: false },
    options: [String],
  },
  { _id: false }
);

const opportunitySchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, default: () => Date.now() },
    title: { type: String, required: [true, 'Title is required'], trim: true, maxlength: 200 },
    type: { type: String, enum: TYPES, required: [true, 'Type is required'] },
    organizer: { type: String, trim: true, maxlength: 150, default: '' },
    description: { type: String, default: '', maxlength: 2000 },
    mode: { type: String, enum: ['online', 'offline', 'hybrid'], default: 'online' },
    cost: { type: String, enum: ['free', 'paid', 'varies'], default: 'free' },
    deadline: { type: String, default: null, match: [/^\d{4}-\d{2}-\d{2}$/, 'deadline must be YYYY-MM-DD'] },
    startDate: { type: String, default: null },
    endDate: { type: String, default: null },
    location: { type: String, default: '' },
    link: { type: String, default: '' },
    image: { type: String, default: '' },
    poster: { type: String, default: '' },
    tags: { type: [String], default: [] },
    eligibility: { type: String, default: '' },
    benefits: { type: String, default: '' },
    howToApply: { type: String, default: '' },
    ageMin: { type: Number, default: null },
    ageMax: { type: Number, default: null },
    countries: { type: [String], default: [] },
    selection: { type: String, enum: ['open', 'merit-based', 'application-based'], default: 'open' },
    status: { type: String, enum: ['pending', 'approved'], default: 'pending' },
    submittedBy: { type: Number, default: null },
    source: { type: String, default: 'manual' },
    form: { questions: [questionSchema] },
  },
  { timestamps: true }
);

// Indexes: text search, and compound indexes for the common queries
opportunitySchema.index({ title: 'text', description: 'text', organizer: 'text', tags: 'text' });
opportunitySchema.index({ type: 1, deadline: 1 });
opportunitySchema.index({ status: 1, deadline: 1 });

// Virtual: computed, not stored
opportunitySchema.virtual('daysLeft').get(function () {
  return this.deadline ? Math.ceil((new Date(this.deadline) - Date.now()) / 86400000) : null;
});

// Static method: approved opportunities closing in the next 7 days
opportunitySchema.statics.closingSoon = function () {
  const today = new Date().toISOString().slice(0, 10);
  const week = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
  return this.find({ status: 'approved', deadline: { $gte: today, $lte: week } }).sort({ deadline: 1 });
};

opportunitySchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => { delete ret._id; delete ret.__v; return ret; },
});

module.exports = mongoose.model('Opportunity', opportunitySchema);