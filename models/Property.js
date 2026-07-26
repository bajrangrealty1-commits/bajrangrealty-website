// ============================================
// models/Property.js — Property Schema
// ============================================

const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters'],
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },

    description: {
      type: String,
      required: [true, 'Property description is required'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters'],
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },

    location: {
      address: {
        type: String,
        required: [true, 'Address is required'],
        trim: true,
      },
      city: {
        type: String,
        required: [true, 'City is required'],
        trim: true,
        default: 'Noida',
      },
      state: {
        type: String,
        default: 'Uttar Pradesh',
        trim: true,
      },
      pincode: {
        type: String,
        trim: true,
      },
    },

    price: {
      amount: {
        type: Number,
        required: [true, 'Price is required'],
        min: [0, 'Price cannot be negative'],
      },
      // e.g. "₹", "$"
      currency: {
        type: String,
        default: '₹',
      },
      // e.g. "Lakh", "Crore", "Total"
      unit: {
        type: String,
        enum: ['Lakh', 'Crore', 'Total', 'Per Sq Ft'],
        default: 'Lakh',
      },
      // e.g. "onwards", "negotiable"
      label: {
        type: String,
        default: '',
      },
    },

    // Multiple images stored as filenames
    images: [
      {
        filename: { type: String, required: true },
        url: { type: String, required: true },
        isPrimary: { type: Boolean, default: false },
      },
    ],

    features: {
      bedrooms: {
        type: Number,
        min: [0, 'Bedrooms cannot be negative'],
        default: 0,
      },
      bathrooms: {
        type: Number,
        min: [0, 'Bathrooms cannot be negative'],
        default: 0,
      },
      // in sq. ft.
      area: {
        type: Number,
        min: [0, 'Area cannot be negative'],
      },
      areaUnit: {
        type: String,
        enum: ['sq ft', 'sq mt', 'sq yard', 'acres', 'bigha'],
        default: 'sq ft',
      },
      parking: { type: Boolean, default: false },
      furnished: {
        type: String,
        enum: ['Unfurnished', 'Semi-Furnished', 'Fully Furnished', 'N/A'],
        default: 'N/A',
      },
      floor: { type: Number, default: null },
      totalFloors: { type: Number, default: null },
    },

    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: [
        'apartment',
        'villa',
        'plot',
        'commercial',
        'house',
        'penthouse',
        'studio',
        'farmhouse',
      ],
      lowercase: true,
    },

    // buy / rent / lease
    listingType: {
      type: String,
      enum: ['buy', 'rent', 'lease'],
      default: 'buy',
    },

    // ready-to-move / under-construction
    status: {
      type: String,
      enum: ['ready-to-move', 'under-construction', 'coming-soon', 'sold'],
      default: 'ready-to-move',
    },

    amenities: [
      {
        type: String,
        trim: true,
      },
    ],

    isFeatured: {
      type: Boolean,
      default: false,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    // Who added this (admin user reference)
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
    },

    viewCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for faster searches
propertySchema.index({ category: 1 });
propertySchema.index({ listingType: 1 });
propertySchema.index({ 'location.city': 1 });
propertySchema.index({ isFeatured: 1 });
propertySchema.index({ isActive: 1 });
propertySchema.index({ createdAt: -1 });
propertySchema.index({ 'price.amount': 1 });

// Text search index
propertySchema.index({
  title: 'text',
  description: 'text',
  'location.address': 'text',
  'location.city': 'text',
});

module.exports = mongoose.model('Property', propertySchema);
