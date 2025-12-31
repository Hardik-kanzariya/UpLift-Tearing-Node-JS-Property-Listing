const multer = require('multer');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/')
    },
    filename: (req, file, cb) => {
        cb(null, `IMG-${Date.now()}`);
    }
});

const uploadImage = multer({ storage: storage });

module.exports = uploadImage;
