import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getMatchHistory = tool({
  name: "get_match_history",

  description: "Get League of Legends match IDs from a player's match history.",

  parameters: z.object({
    puuid: z.string().describe("The player's PUUID."),
    region: z
      .enum(["americas", "europe", "asia", "sea"])
      .describe("The Riot regional routing value."),

    start: z
      .number()
      .int()
      .optional()
      .describe("Optional starting match index."),

    count: z
      .number()
      .int()
      .min(1)
      .max(100)
      .optional()
      .describe("Optional number of matches to return."),
  }),

  deferLoading: true,

  async execute({ puuid, region, start, count }) {
    const params = new URLSearchParams();

    if (start !== undefined) {
      params.set("start", String(start));
    }

    if (count !== undefined) {
      params.set("count", String(count));
    }

    const query = params.toString();

    return await Riot.request(
      region,
      `/lol/match/v5/matches/by-puuid/${encodeURIComponent(
        puuid,
      )}/ids${query ? `?${query}` : ""}`,
    );
  },
});
