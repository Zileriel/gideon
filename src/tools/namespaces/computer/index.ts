import { toolNamespace } from "@openai/agents";

import screenshot from "./screenshot.js";
import click from "./click.js";
import doubleClick from "./doubleClick.js";
import scroll from "./scroll.js";
import type from "./type.js";
import wait from "./wait.js";
import move from "./move.js";
import keypress from "./keypress.js";
import drag from "./drag.js";

export const computerNamespace = toolNamespace({
  name: "computer",

  description:
    "Tools for controlling and interacting with the user's Windows computer, including screenshots, mouse actions, keyboard input, scrolling, and dragging.",

  tools: [
    screenshot,
    click,
    doubleClick,
    scroll,
    type,
    wait,
    move,
    keypress,
    drag,
  ],
});
