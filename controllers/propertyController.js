// ============================================
// controllers/propertyController.js
// ============================================

const Property = require('../models/Property');
const { uploadPropertyImage, cleanupPropertyImages } = require('../utils/storage');

// ── Helper: strip createdBy before returning to public endpoints ──
const omitCreatedBy = (property) => {
  if (!property) return property;
  const { createdBy, ...rest } = property;
  return rest;
};

// ── @desc   Get all properties (Public, with filters & pagination)
// ── @route  GET /api/properties
// ── @access Public
const getAllProperties = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;

    const { total, properties } = await Property.getAllProperties({
      page,
      limit,
      category: req.query.category,
      listingType: req.query.listingType,
      status: req.query.status,
      isFeatured: req.query.isFeatured !== undefined ? req.query.isFeatured === 'true' : undefined,
      city: req.query.city,
      minPrice: req.query.minPrice,
      maxPrice: req.query.maxPrice,
      search: req.query.search,
      sort: req.query.sort,
    });

    res.status(200).json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      count: properties.length,
      data: properties.map(omitCreatedBy),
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
    const properties = await Property.getFeaturedProperties();

    res.status(200).json({
      success: true,
      count: properties.length,
      data: properties.map(omitCreatedBy),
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
    const property = await Property.getPropertyById(req.params.id);

    if (!property || !property.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Property not found.',
      });
    }

    // Increment view count (fire and forget)
    Property.incrementViewCount(req.params.id);

    res.status(200).json({
      success: true,
      data: omitCreatedBy(property),
    });
  } catch (error) {
    next(error);
  }
};

// ── @desc   Create new property (Admin)
// ── @route  POST /api/properties
// ── @access Private (Admin)
const createProperty = async (req, res, next) => {
  const uploadedFilenames = [];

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

    // Upload images to Supabase Storage
    const images = [];
    if (req.files && req.files.length > 0) {
      for (let index = 0; index < req.files.length; index++) {
        const uploaded = await uploadPropertyImage(req.files[index]);
        uploadedFilenames.push(uploaded.filename);
        images.push({ filename: uploaded.filename, url: uploaded.url, isPrimary: index === 0 });
      }
    }

    const property = await Property.createProperty(
      {
        title,
        description,
        location,
        price,
        features: features || {},
        category,
        listingType,
        status,
        amenities: amenities || [],
        isFeatured: isFeatured === 'true' || isFeatured === true,
        createdBy: req.admin.id,
      },
      images
    );

    res.status(201).json({
      success: true,
      message: 'Property created successfully.',
      data: property,
    });
  } catch (error) {
    // If property creation fails, delete any images already uploaded
    await cleanupPropertyImages(uploadedFilenames);
    next(error);
  }
};

// ── @desc   Update property (Admin)
// ── @route  PUT /api/properties/:id
// ── @access Private (Admin)
const updateProperty = async (req, res, next) => {
  const uploadedFilenames = [];

  try {
    const existing = await Property.getPropertyById(req.params.id);

    if (!existing) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }

    // Parse nested JSON fields if needed
    let { location, price, features, amenities, isFeatured, removeImages, ...rest } = req.body;
    if (typeof location === 'string') location = JSON.parse(location);
    if (typeof price === 'string') price = JSON.parse(price);
    if (typeof features === 'string') features = JSON.parse(features);
    if (typeof amenities === 'string') amenities = JSON.parse(amenities);
    if (typeof removeImages === 'string') removeImages = JSON.parse(removeImages);

    const removeFilenames = Array.isArray(removeImages) ? removeImages : [];

    // Upload any new images
    const newImages = [];
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const uploaded = await uploadPropertyImage(file);
        uploadedFilenames.push(uploaded.filename);
        newImages.push(uploaded);
      }
    }

    const patch = {
      ...rest,
      ...(location && { location }),
      ...(price && { price }),
      ...(features && { features }),
      ...(amenities !== undefined && { amenities }),
      ...(isFeatured !== undefined && { isFeatured: isFeatured === 'true' || isFeatured === true }),
    };

    await Property.updateProperty(req.params.id, patch, { removeFilenames, newImages });

    // Only remove from Storage once the DB update has committed successfully
    await cleanupPropertyImages(removeFilenames);

    const updatedProperty = await Property.getPropertyById(req.params.id);

    res.status(200).json({
      success: true,
      message: 'Property updated successfully.',
      data: updatedProperty,
    });
  } catch (error) {
    await cleanupPropertyImages(uploadedFilenames);
    next(error);
  }
};

// ── @desc   Delete property (Admin)
// ── @route  DELETE /api/properties/:id
// ── @access Private (Admin)
const deleteProperty = async (req, res, next) => {
  try {
    const property = await Property.getPropertyById(req.params.id);

    if (!property) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }

    await Property.deletePropertyById(req.params.id);

    // Delete all associated images from Supabase Storage
    await cleanupPropertyImages(property.images.map((img) => img.filename));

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
    const result = await Property.toggleActive(req.params.id);
    if (!result) {
      return res.status(404).json({ success: false, message: 'Property not found.' });
    }

    res.status(200).json({
      success: true,
      message: `Property ${result.isActive ? 'activated' : 'deactivated'} successfully.`,
      data: { isActive: result.isActive },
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
