const multer = require('multer');
const ApiError = require('../../utils/ApiError');

const storage = multer.memoryStorage();

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 1024 * 1024 * 100 // 100MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/zip' || file.mimetype === 'application/x-zip-compressed') {
      cb(null, true);
    } else {
      cb(ApiError.badRequest('Invalid file type. Only .zip files are allowed.'), false);
    }
  }
});

module.exports = upload;