import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getPlayerLeagueEntries = tool({
  name: "get_player_league_entries",

  description:
    "Get a League of Legends player's ranked entries, ranks, tiers, LP, wins and losses.",

  parameters: z.object({
    puuid: z.string().describe("The player's encrypted PUUID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ puuid, platform }) {
    return await Riot.request(
      platform,
      `/lol/league/v4/entries/by-puuid/${encodeURIComponent(puuid)}`,
    );
  },
});
