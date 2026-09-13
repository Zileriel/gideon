import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getAllClashTournaments = tool({
  name: "get_all_clash_tournaments",

  description:
    "Get all currently available League of Legends Clash tournaments.",

  parameters: z.object({
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ platform }) {
    return await Riot.request(platform, "/lol/clash/v1/tournaments");
  },
});
