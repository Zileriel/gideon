import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_ROOT = fileURLToPath(new URL("../../", import.meta.url));

export const GIDEON_HOME = path.join(os.homedir(), ".gideon");

export const CREDENTIALS_DIR = path.join(GIDEON_HOME, "credentials");

export const DATA_DIR = path.join(GIDEON_HOME, "data");

export const RESOURCES_DIR = path.join(PACKAGE_ROOT, "resources");

export const ASSETS_DIR = path.join(PACKAGE_ROOT, "assets");
