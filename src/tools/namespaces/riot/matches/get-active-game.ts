import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getActiveGame = tool({
  name: "get_active_game",

  description:
    "Get information about a League of Legends game that a player is currently playing.",

  parameters: z.object({
    puuid: z.string().describe("The player's encrypted PUUID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ puuid, platform }) {
    return Riot.request(
      platform,
      `/lol/spectator/v5/active-games/by-summoner/${encodeURIComponent(puuid)}`,
    );
  },
});
