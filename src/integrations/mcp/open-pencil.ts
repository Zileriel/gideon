import { MCPServerStdio, createMCPToolStaticFilter } from "@openai/agents";

const OPENPENCIL_TOOLS = [
  // Documents
  "new_document",
  "open_file",
  "save_file",
  "list_documents",

  // Pages / inspection
  "get_current_page",
  "get_page_tree",
  "list_pages",
  "switch_page",
  "get_selection",
  "get_node",
  "query_nodes",
  "find_nodes",

  // Creation
  "create_page",
  "create_shape",
  "create_vector",
  "create_component",
  "create_instance",

  // Modification
  "update_node",
  "rename_node",
  "delete_node",
  "clone_node",
  "reparent_node",
  "node_move",
  "node_resize",
  "set_layout",
  "set_layout_child",

  // Styling
  "set_fill",
  "set_stroke",
  "set_radius",
  "set_opacity",
  "set_effects",
  "set_font",
  "set_text",
  "set_text_properties",
  "set_text_resize",
  "set_rotation",

  // Structure
  "group_nodes",
  "ungroup_node",
  "node_to_component",
  "flatten_nodes",
  "arrange",

  // Rendering / viewport
  "render",
  "viewport_zoom_to_fit",

  // Export
  "export_svg",
  "export_pdf",
  "export_image",
] as const;

export class OpenPencil {
  private static _server?: MCPServerStdio;

  static get server(): MCPServerStdio {
    if (!this._server) {
      this._server = new MCPServerStdio({
        name: "OpenPencil",
        fullCommand: "npx --quiet openpencil-mcp",

        toolFilter: createMCPToolStaticFilter({
          allowed: [...OPENPENCIL_TOOLS],
        }),
      });
    }

    return this._server;
  }

  static async connect(): Promise<void> {
    await this.server.connect();
  }

  static async close(): Promise<void> {
    if (!this._server) return;
    await this._server.close();
    this._server = undefined;
  }
}
