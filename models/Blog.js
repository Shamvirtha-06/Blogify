const mongoose = require('mongoose');

const authorSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      default: 'usr_author'
    },
    name: {
      type: String,
      default: 'Blogify Author',
      trim: true
    },
    avatar: {
      type: String,
      default: 'https://ui-avatars.com/api/?name=Blogify+Author&background=7C3AED&color=ffffff&bold=true'
    },
    role: {
      type: String,
      default: 'Author'
    }
  },
  { _id: false }
);

const blogSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
      trim: true
    },
    category: {
      type: String,
      default: 'Technology',
      trim: true
    },
    tags: {
      type: [String],
      default: []
    },
    coverImage: {
      type: String,
      default: 'https://images.unsplash.com/photo-1499750310107-5fef28a66643?auto=format&fit=crop&w=1200&q=80'
    },
    author: {
      type: authorSchema,
      default: () => ({})
    },
    status: {
      type: String,
      enum: ['published', 'draft'],
      default: 'published'
    },
    likesCount: {
      type: Number,
      default: 0,
      min: 0
    },
    readingTime: {
      type: String,
      default: '3 min read'
    },
    publishedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

blogSchema.set('toJSON', {
  virtuals: true,
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  }
});

module.exports = mongoose.model('Blog', blogSchema);
