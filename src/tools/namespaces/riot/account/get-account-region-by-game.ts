import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getAccountRegionByGame = tool({
  name: "get_account_region_by_game",

  description:
    "Get the region associated with a player's Riot account for a specific Riot game.",

  parameters: z.object({
    puuid: z.string().describe("The player's PUUID."),
    game: z.string().describe("The Riot game identifier."),
    region: z
      .enum(["americas", "europe", "asia", "sea"])
      .describe("The Riot regional routing value."),
  }),

  deferLoading: true,

  async execute({ puuid, game, region }) {
    return await Riot.request(
      region,
      `/riot/account/v1/region/by-game/${encodeURIComponent(
        game,
      )}/by-puuid/${encodeURIComponent(puuid)}`,
    );
  },
});
