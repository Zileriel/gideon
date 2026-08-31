/* -------------------------------------------------------------------------- */
/*                                Vector Stores                               */
/* -------------------------------------------------------------------------- */

import OpenAI from "../integrations/openai.js";

export const userFiles = await OpenAI.createVectorStore("user_files");
export const systemFiles = await OpenAI.createVectorStore("system_files");
