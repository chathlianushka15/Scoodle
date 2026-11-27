const mongoose = require('mongoose');

const responseSchema = new mongoose.Schema(
  {
    id: { type: Number, unique: true, default: () => Date.now() },
    opportunityId: { type: Number, required: true },
    userId: { type: Number, required: true },
    answers: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

responseSchema.index({ userId: 1, opportunityId: 1 }, { unique: true });
responseSchema.index({ opportunityId: 1 });

responseSchema.virtual('applicant', { ref: 'User', localField: 'userId', foreignField: 'id', justOne: true });
responseSchema.virtual('opportunity', { ref: 'Opportunity', localField: 'opportunityId', foreignField: 'id', justOne: true });

responseSchema.set('toJSON', {
  virtuals: true,
  transform: (doc, ret) => { delete ret._id; delete ret.__v; return ret; },
});

module.exports = mongoose.model('Response', responseSchema);