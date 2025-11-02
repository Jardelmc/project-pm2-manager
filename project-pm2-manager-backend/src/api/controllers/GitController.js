const asyncHandler = require('../../utils/asyncHandler');
const GitService = require('../../core/services/GitService');
class GitController {
  getStatus = asyncHandler(async (req, res) => {
    const status = await GitService.getApplicationGitStatus(req.params.id);
    res.status(200).json({ success: true, data: status });
  });
  pullChanges = asyncHandler(async (req, res) => {
    const result = await GitService.pullApplicationChanges(req.params.id);
    res.status(200).json({ success: true, data: result });
  });

  stashChanges = asyncHandler(async (req, res) => {
    const result = await GitService.stashApplicationChanges(req.params.id);
    res.status(200).json({ success: true, data: result });
  });
}

module.exports = new GitController();