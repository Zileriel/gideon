import { imageGenerationTool } from "@openai/agents";
import { IMAGE_GENERATION_OPTIONS } from "../../config.js";

export default imageGenerationTool(IMAGE_GENERATION_OPTIONS) as any;
