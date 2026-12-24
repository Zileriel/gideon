import dotenv from "dotenv";
import path from "node:path";
import { GIDEON_HOME } from "./paths.js";

dotenv.config({
  path: path.join(GIDEON_HOME, ".env"),
  quiet: true,
});
