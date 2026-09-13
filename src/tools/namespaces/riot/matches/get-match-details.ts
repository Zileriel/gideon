import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getMatchDetails = tool({
  name: "get_match_details",

  description: "Get complete League of Legends match details using a match ID.",

  parameters: z.object({
    matchId: z.string().describe("The League of Legends match ID."),
    region: z
      .enum(["americas", "europe", "asia", "sea"])
      .describe("The Riot regional routing value."),
  }),

  deferLoading: true,

  async execute({ matchId, region }) {
    return await Riot.request(
      region,
      `/lol/match/v5/matches/${encodeURIComponent(matchId)}`,
    );
  },
});
