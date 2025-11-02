const asyncHandler = require('../../utils/asyncHandler');
const ImportService = require('../../core/services/ImportService');
const ApiError = require('../../utils/ApiError');

class ImportController {
  analyzeGit = asyncHandler(async (req, res) => {
    const { gitUrl } = req.body;

    if (!gitUrl || typeof gitUrl !== 'string') {
      throw ApiError.badRequest('A valid string "gitUrl" is required.');
    }

    const analysisResults = await ImportService.analyzeGitRepo(gitUrl);
    res.status(200).json({ success: true, data: analysisResults });
  });

  analyzeZip = asyncHandler(async (req, res) => {
    if (!req.file) {
      throw ApiError.badRequest('A valid "file" (zip) is required.');
    }

    const analysisResults = await ImportService.analyzeZip(req.file.buffer);
    res.status(200).json({ success: true, data: analysisResults });
  });
}

module.exports = new ImportController();