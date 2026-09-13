import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../../integrations/riot.js";

export const getClashTeam = tool({
  name: "get_clash_team",

  description: "Get detailed information about a League of Legends Clash team.",

  parameters: z.object({
    teamId: z.string().describe("The Clash team ID."),
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ teamId, platform }) {
    return await Riot.request(
      platform,
      `/lol/clash/v1/teams/${encodeURIComponent(teamId)}`,
    );
  },
});
