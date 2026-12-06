// Commit messages must follow Conventional Commits (feat:, fix:, docs:, chore: …).
// release-please derives the next version and the changelog from them.
export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    // Subjects may start with names such as HACS or README.
    "subject-case": [0],
    // Dependabot puts release notes with long lines and URLs into the body.
    "body-max-line-length": [0],
    "footer-max-line-length": [0],
  },
};
