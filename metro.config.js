const fs = require("fs");
const path = require("path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// pdf-lib ships its own tslib that Metro can't read through its "exports" list,
// so we point it straight at the plain file on disk.
const PDF_LIB_TSLIB = path.join(__dirname, "node_modules", "pdf-lib", "node_modules", "tslib", "tslib.js");
const ROOT_TSLIB = path.join(__dirname, "node_modules", "tslib", "tslib.js");

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === "tslib" && context.originModulePath.includes(path.join("node_modules", "pdf-lib"))) {
    const filePath = fs.existsSync(PDF_LIB_TSLIB) ? PDF_LIB_TSLIB : ROOT_TSLIB;
    if (fs.existsSync(filePath)) return { type: "sourceFile", filePath };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;