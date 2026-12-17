const mongoose = require('mongoose');

const leetcodePracticeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    problemId: {
      type: String,
      default: '',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    titleSlug: {
      type: String,
      required: true,
      trim: true,
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
    topic: {
      type: String,
      required: true,
      trim: true,
    },
    level: {
      type: String,
      enum: ['basic', 'intermediate', 'advanced'],
      default: 'intermediate',
    },
    status: {
      type: String,
      enum: ['todo', 'attempted', 'solved'],
      default: 'todo',
    },
    notes: {
      type: String,
      default: '',
      trim: true,
    },
    sheets: {
      type: [String],
      default: [],
    },
    companies: {
      type: [String],
      default: [],
    },
    solvedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

leetcodePracticeSchema.index({ userId: 1, titleSlug: 1 }, { unique: true });
leetcodePracticeSchema.index({ userId: 1, status: 1 });
leetcodePracticeSchema.index({ userId: 1, topic: 1 });

const LeetCodePractice = mongoose.model('LeetCodePractice', leetcodePracticeSchema);

module.exports = LeetCodePractice;
