import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../integrations/riot.js";

export const getFreeChampionRotation = tool({
  name: "get_free_champion_rotation",

  description: "Get the current free champion rotation in League of Legends.",

  parameters: z.object({
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ platform }) {
    return await Riot.request(platform, "/lol/platform/v3/champion-rotations");
  },
});
