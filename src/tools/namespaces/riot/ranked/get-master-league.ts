import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getMasterLeague = tool({
  name: "get_master_league",

  description:
    "Get the Master ranked league for a specific League of Legends queue.",

  parameters: z.object({
    queue: z.string().describe("Queue type, for example RANKED_SOLO_5x5."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ queue, platform }) {
    return await Riot.request(
      platform,
      `/lol/league/v4/masterleagues/by-queue/${encodeURIComponent(queue)}`,
    );
  },
});
