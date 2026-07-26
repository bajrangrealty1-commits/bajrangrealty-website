require('dotenv').config();
const connectDB = require('../config/db');
const Property = require('../models/Property');

const seedProperties = async () => {
  try {
    await connectDB();
    await Property.deleteMany();

    const properties = [
      {
        title: "Jacob & Co. Residences Sec-97 Noida",
        description: "Ultra luxury branded residency project in prime Noida location with world class amenities.",

        category: "apartment",

        // ✅ FIXED
        listingType: "buy",

        price: {
          amount: 250,
          currency: "₹",
          unit: "Lakh",   // ✅ correct
          label: "onwards"
        },

        location: {
          address: "Sector 97",
          city: "Noida",
          state: "Uttar Pradesh"
        },

        features: {
          bedrooms: 4,
          bathrooms: 5,
          area: 5000,
          areaUnit: "sq ft"
        },

        // ✅ FIXED (BOTH REQUIRED)
        images: [
          {
            filename: "house1.jpg",
            url: "https://images.unsplash.com/photo-1568605114967-8130f3a36994",
            isPrimary: true
          }
        ],

        status: "ready-to-move",
        isFeatured: true,
        isActive: true
      }
    ];

    await Property.insertMany(properties);

    console.log("✅ Properties Seeded Successfully!");
    process.exit();

  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
};

seedProperties();