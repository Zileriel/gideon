import { tool } from "@openai/agents";
import { z } from "zod";
import { Riot } from "../../../integrations/riot.js";

export const getLeagueServerStatus = tool({
  name: "get_league_server_status",

  description:
    "Get the current League of Legends server status, incidents and maintenance information.",

  parameters: z.object({
    platform: z.string().describe("League platform routing value."),
  }),

  deferLoading: true,

  async execute({ platform }) {
    return await Riot.request(platform, "/lol/status/v4/platform-data");
  },
});
