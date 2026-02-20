const multer = require("multer");
const { CloudinaryStorage } = require("multer-storage-cloudinary");
const cloudinary = require("./cloudinary");

const storage = new CloudinaryStorage({
    cloudinary,
    params: {
        folder: "aahalyrics",
        allowed_formats: ["jpg", "png", "jpeg", "webp"]
    }
});

module.exports = multer({ storage });