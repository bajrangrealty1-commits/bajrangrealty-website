// ============================================
// controllers/enquiryController.js
// ============================================

const Enquiry = require('../models/Enquiry');

// ── @desc   Submit a new enquiry (Public)
// ── @route  POST /api/enquiries
// ── @access Public
const submitEnquiry = async (req, res, next) => {
  try {
    const { name, email, phone, message, propertyId, propertyTitle } = req.body;

    const enquiry = await Enquiry.create({
      name,
      email,
      phone,
      message,
      propertyId: propertyId || null,
      propertyTitle: propertyTitle || null,
    });

    res.status(201).json({
      success: true,
      message: 'Thank you! Your enquiry has been submitted. We will contact you shortly.',
      data: {
        id: enquiry.id,
        name: enquiry.name,
        email: enquiry.email,
        createdAt: enquiry.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── @desc   Get all enquiries (Admin)
// ── @route  GET /api/enquiries
// ── @access Private (Admin)
const getAllEnquiries = async (req, res, next) => {
  try {
    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    const { total, enquiries } = await Enquiry.getAll({
      page,
      limit,
      status: req.query.status,
      email: req.query.email,
    });

    res.status(200).json({
      success: true,
      total,
      page,
      totalPages: Math.ceil(total / limit),
      count: enquiries.length,
      data: enquiries,
    });
  } catch (error) {
    next(error);
  }
};

// ── @desc   Get single enquiry (Admin)
// ── @route  GET /api/enquiries/:id
// ── @access Private (Admin)
const getEnquiry = async (req, res, next) => {
  try {
    const enquiry = await Enquiry.getById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found.',
      });
    }

    res.status(200).json({
      success: true,
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};

// ── @desc   Update enquiry status/notes (Admin)
// ── @route  PATCH /api/enquiries/:id
// ── @access Private (Admin)
const updateEnquiry = async (req, res, next) => {
  try {
    const { status, adminNotes } = req.body;

    const enquiry = await Enquiry.updateById(req.params.id, { status, adminNotes });

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Enquiry updated successfully.',
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};

// ── @desc   Delete enquiry (Admin)
// ── @route  DELETE /api/enquiries/:id
// ── @access Private (Admin)
const deleteEnquiry = async (req, res, next) => {
  try {
    const enquiry = await Enquiry.deleteById(req.params.id);

    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: 'Enquiry not found.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Enquiry deleted successfully.',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  submitEnquiry,
  getAllEnquiries,
  getEnquiry,
  updateEnquiry,
  deleteEnquiry,
};
