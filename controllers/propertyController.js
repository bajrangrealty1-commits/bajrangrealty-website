// ============================================
// controllers/propertyController.js
// ============================================

const Property = require('../models/Property');
const fs = require('fs');
const path = require('path');
const { getUploadDir } = require('../utils/uploadPath');

// ── Helper: Build image URL from filename ──
const buildImageUrl = (req, filename) => {
  return `${req.protocol}://${req.get('host')}/uploads/properties/${filename}`;
};

// ── Helper: Delete image file from disk ──
const deleteImageFile = (filename) => {
  const filePath = path.join(getUploadDir(), filename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
};

// ── @desc   Get all properties (Public, with filters & pagination)
// ── @route  GET /api/properties
// ── @access Public
const getAllProperties = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    // Build filter object
    const filter = { isActive: true };

    if (req.query.category) filter.category = req.query.category;
    if (req.query.listingType) filter.listingType = req.query.listingType;
    if (req.query.status) filter.status = req.query.status;
    if (req.query.isFeatured) filter.isFeatured = req.query.isFeatured === 'true';
    if (req.query.city) {
      filter['location.city'] = { $regex: req.query.city, $options: 'i' };
    }

    // Price range filter
    if (req.query.minPrice || req.query.maxPrice) {
      filter['price.amount'] = {};
      if (req.query.minPrice) filter['price.amount'].$gte = Number(req.query.minPrice);
      if (req.query.maxPrice) filter['price.amount'].$lte = Number(req.query.maxPrice);
    }

    // Text search
    if (req.query.search) {
      filter.$text = { $search: req.query.search };
    }

    // Sorting
    let sort = { createdAt: -1 }; // Default: newest first
    if (req.query.sort === 'price_asc') sort = { 'price.amount': 1 };
    if (req.query.sort === 'price_desc') sort = { 'price.amount': -1 };
    if (req.query.sort === 'popular') sort = { viewCount: -1 };

    const total = await Property.countDocuments(filter);
    const properties = await Property.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .select('-createdBy'); // Don't expose who added property

    res.status(200).json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      count: properties.length,
      data: properties,
    });
  } catch (error) {
    next(error);
  }
};

// ── @desc   Get featured properties (Public)
// ── @route  GET /api/properties/featured
// ── @access Public
const getFeaturedProperties = async (req, res, next) => {
  try {
    const properties = await Property.find({ isActive: true, isFeatured: true })
      .sort({ createdAt: -1 })
      .limit(6)
      .select('-createdBy');

    res.status(200).json({
      success: true,
      count: properties.length,
      data: properties,
    });
  } catch (error) {
    next(error);
  }
};

// ── @desc   Get single property (Public)
// ── @route  GET /api/properties/:id
// ── @access Public
const getProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id).select('-createdBy');

    if (!property || !property.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    // Increment view count (fire and forget)
    Property.findByIdAndUpdate(req.params.id, { $inc: { viewCount: 1 } }).exec();

    res.status(200).json({
      success: true,
      data: property,
    });
  } catch (error) {
    next(error);
  }
};

// ── @desc   Create new property (Admin)
// ── @route  POST /api/properties
// ── @access Private (Admin)
const createProperty = async (req, res, next) => {
  try {
    // Parse JSON fields that may be sent as strings from FormData
    let {
      title,
      description,
      location,
      price,
      features,
      category,
      listingType,
      status,
      amenities,
      isFeatured,
    } = req.body;

    // Parse nested objects if sent as JSON strings
    if (typeof location === 'string') location = JSON.parse(location);
    if (typeof price === 'string') price = JSON.parse(price);
    if (typeof features === 'string') features = JSON.parse(features);
    if (typeof amenities === 'string') amenities = JSON.parse(amenities);

    // Process uploaded images
    const images = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach((file, index) => {
        images.push({
          filename: file.filename,
          url: buildImageUrl(req, file.filename),
          isPrimary: index === 0, // First image is primary
        });
      });
    }

    const property = await Property.create({
      title,
      description,
      location,
      price,
      features,
      images,
      category,
      listingType,
      status,
      amenities: amenities || [],
      isFeatured: isFeatured === 'true' || isFeatured === true,
      createdBy: req.admin._id,
    });

    res.status(201).json({
      success: true,
      message: 'Property created successfully.',
      data: property,
    });
  } catch (error) {
    // If property creation fails, delete uploaded files
    if (req.files) {
      req.files.forEach((file) => deleteImageFile(file.filename));
    }
    next(error);
  }
};

// ── @desc   Update property (Admin)
// ── @route  PUT /api/properties/:id
// ── @access Private (Admin)
const updateProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      // Clean up any uploaded files
      if (req.files) req.files.forEach((f) => deleteImageFile(f.filename));
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }

    // Parse nested JSON fields if needed
    let { location, price, features, amenities, isFeatured, ...rest } = req.body;
    if (typeof location === 'string') location = JSON.parse(location);
    if (typeof price === 'string') price = JSON.parse(price);
    if (typeof features === 'string') features = JSON.parse(features);
    if (typeof amenities === 'string') amenities = JSON.parse(amenities);

    // Handle new images
    let images = [...property.images];

    // Remove specific images if requested
    if (req.body.removeImages) {
      let toRemove = req.body.removeImages;
      if (typeof toRemove === 'string') toRemove = JSON.parse(toRemove);
      toRemove.forEach((filename) => {
        deleteImageFile(filename);
        images = images.filter((img) => img.filename !== filename);
      });
    }

    // Add new images
    if (req.files && req.files.length > 0) {
      req.files.forEach((file) => {
        images.push({
          filename: file.filename,
          url: buildImageUrl(req, file.filename),
          isPrimary: false,
        });
      });
      // Ensure at least one is primary
      if (images.length > 0 && !images.some((img) => img.isPrimary)) {
        images[0].isPrimary = true;
      }
    }

    // Build update object
    const updateData = {
      ...rest,
      ...(location && { location }),
      ...(price && { price }),
      ...(features && { features }),
      ...(amenities !== undefined && { amenities }),
      images,
      isFeatured: isFeatured === 'true' || isFeatured === true,
    };

    const updatedProperty = await Property.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Property updated successfully.',
      data: updatedProperty,
    });
  } catch (error) {
    if (req.files) req.files.forEach((f) => deleteImageFile(f.filename));
    next(error);
  }
};

// ── @desc   Delete property (Admin)
// ── @route  DELETE /api/properties/:id
// ── @access Private (Admin)
const deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);

    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }

    // Delete all associated images from disk
    property.images.forEach((img) => deleteImageFile(img.filename));

    await Property.findByIdAndDelete(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Property deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

// ── @desc   Toggle property active status (Admin)
// ── @route  PATCH /api/properties/:id/toggle
// ── @access Private (Admin)
const togglePropertyStatus = async (req, res, next) => {
  try {
    const property = await Property.findById(req.params.id);
    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }

    property.isActive = !property.isActive;
    await property.save();

    res.status(200).json({
      success: true,
      message: `Property ${property.isActive ? 'activated' : 'deactivated'} successfully.`,
      data: { isActive: property.isActive },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllProperties,
  getFeaturedProperties,
  getProperty,
  createProperty,
  updateProperty,
  deleteProperty,
  togglePropertyStatus,
};
