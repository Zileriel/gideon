import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getLeagueEntriesByRank = tool({
  name: "get_league_entries_by_rank",

  description:
    "Get League of Legends ranked players for a specific queue, tier and division.",

  parameters: z.object({
    queue: z.string().describe("Queue type."),
    tier: z.string().describe("Rank tier, for example GOLD or DIAMOND."),
    division: z
      .string()
      .describe("Rank division, for example I, II, III or IV."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ queue, tier, division, platform }) {
    return await Riot.request(
      platform,
      `/lol/league/v4/entries/${encodeURIComponent(
        queue,
      )}/${encodeURIComponent(tier)}/${encodeURIComponent(division)}`,
    );
  },
});
