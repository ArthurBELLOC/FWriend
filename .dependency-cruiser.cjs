module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment:
        "This dependency is part of a circular relationship. Break the cycle by extracting the shared code into its own module or inverting the dependency.",
      from: {},
      to: {
        circular: true,
      },
    },
  ],
  options: {
    tsConfig: {
      fileName: "tsconfig.base.json",
    },
    doNotFollow: {
      path: "node_modules",
    },
    exclude: {
      path: "tools/gate-fixtures",
    },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
    },
  },
};
