import { OpenPencil } from "./integrations/mcp/open-pencil.js";

async function main() {
  console.log(`
   ██████╗ ██╗██████╗ ███████╗ ██████╗ ███╗   ██╗  
  ██╔════╝ ██║██╔══██╗██╔════╝██╔═══██╗████╗  ██║  
  ██║  ███╗██║██║  ██║█████╗  ██║   ██║██╔██╗ ██║   
  ██║   ██║██║██║  ██║██╔══╝  ██║   ██║██║╚██╗██║   
  ╚██████╔╝██║██████╔╝███████╗╚██████╔╝██║ ╚████║  
   ╚═════╝ ╚═╝╚═════╝ ╚══════╝ ╚═════╝ ╚═╝  ╚═══╝  
                 AI Desktop Agent
`);

  await OpenPencil.connect();

  console.log("MCP servers connected successfully.");

  await OpenPencil.close();
}

await main();
