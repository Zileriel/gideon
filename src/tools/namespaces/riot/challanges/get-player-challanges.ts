import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getPlayerChallenges = tool({
  name: "get_player_challenges",

  description:
    "Get League of Legends challenge progress and challenge information for a player.",

  parameters: z.object({
    puuid: z.string().describe("The player's PUUID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ puuid, platform }) {
    return await Riot.request(
      platform,
      `/lol/challenges/v1/player-data/${encodeURIComponent(puuid)}`,
    );
  },
});
