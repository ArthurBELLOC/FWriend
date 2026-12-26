export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "scope-empty": [2, "never"],
    "trailer-exists": [2, "never", "Co-authored-by"],
  },
};
