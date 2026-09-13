import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getClashTournamentByTeam = tool({
  name: "get_clash_tournament_by_team",

  description: "Get Clash tournament information associated with a Clash team.",

  parameters: z.object({
    teamId: z.string().describe("The Clash team ID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ teamId, platform }) {
    return await Riot.request(
      platform,
      `/lol/clash/v1/tournaments/by-team/${encodeURIComponent(teamId)}`,
    );
  },
});
