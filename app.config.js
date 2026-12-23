// Extends app.json. GitHub Pages serves the site from /<repository name>, and the
// deploy workflow passes that path in. It is empty for local development.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, baseUrl: process.env.PAGES_BASE_PATH ?? '' },
});
