import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getClashTournament = tool({
  name: "get_clash_tournament",

  description:
    "Get detailed information about a League of Legends Clash tournament.",

  parameters: z.object({
    tournamentId: z.number().int().describe("The Clash tournament ID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ tournamentId, platform }) {
    return await Riot.request(
      platform,
      `/lol/clash/v1/tournaments/${tournamentId}`,
    );
  },
});
