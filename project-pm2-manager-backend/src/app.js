const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const errorHandlerMiddleware = require('./api/middlewares/errorHandlerMiddleware');
const routes = require('./api/routes');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- SERVE FRONTEND ---
const frontendBuildPath = path.join(__dirname, 'public');
const indexPath = path.join(frontendBuildPath, 'index.html');

// Serve static files (js, css, images)
app.use(express.static(frontendBuildPath));
// --- END SERVE FRONTEND ---

// API routes
app.use('/api', routes);

// --- SPA CATCH-ALL ---
// For any route not caught by API, serve the index.html
app.get('*', (req, res, next) => {
  // Check if index.html exists
  fs.access(indexPath, fs.constants.F_OK, (err) => {
    if (err) {
      // File doesn't exist
      return res.status(500).send('Frontend build (index.html) not found. Please run the build process (npm run build) in the root directory.');
    }
    // File exists, send it
    res.sendFile(indexPath);
  });
});
// --- END SPA CATCH-ALL ---

app.use(errorHandlerMiddleware);

module.exports = app;