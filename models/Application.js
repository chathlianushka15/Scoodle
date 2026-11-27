const mongoose = require('mongoose');

const applicationSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, default: () => Date.now() },
    userId: { type: Number, required: true, index: true },
    opportunityId: { type: Number, required: true },
    status: { type: String, enum: ['saved', 'applied', 'shortlisted', 'rejected'], default: 'saved' },
  },
  { timestamps: true }
);

// One record per user per opportunity (unique compound index)
applicationSchema.index({ userId: 1, opportunityId: 1 }, { unique: true });

// Virtual populate: links to the Opportunity by its numeric id (referencing)
applicationSchema.virtual('opportunity', {
  ref: 'Opportunity', localField: 'opportunityId', foreignField: 'id', justOne: true,
});

applicationSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => { delete ret._id; delete ret.__v; return ret; },
});

module.exports = mongoose.model('Application', applicationSchema);