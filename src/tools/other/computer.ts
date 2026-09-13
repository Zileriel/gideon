import { computerTool, type Computer } from "@openai/agents";
import screenshotDesktop from "screenshot-desktop";
import {
  Button,
  keyboard,
  mouse,
  Point,
  resolveButton,
  resolveKey,
  straightTo,
} from "../shared/computer.js";

/* -------------------------------------------------------------------------- */
/*                                   Config                                   */
/* -------------------------------------------------------------------------- */

const computer: Computer = {
  environment: "windows",
  dimensions: [1920, 1080],

  screenshot: async () => {
    const buffer = await screenshotDesktop({ format: "png" });
    return buffer.toString("base64");
  },

  click: async (x, y, button) => {
    await mouse.setPosition(new Point(x, y));
    await mouse.click(resolveButton(button));
  },

  doubleClick: async (x, y) => {
    await mouse.setPosition(new Point(x, y));
    await mouse.doubleClick(Button.LEFT);
  },

  scroll: async (x, y, scrollX, scrollY) => {
    await mouse.setPosition(new Point(x, y));
    if (scrollY > 0) await mouse.scrollDown(scrollY);
    else if (scrollY < 0) await mouse.scrollUp(-scrollY);
    if (scrollX > 0) await mouse.scrollRight(scrollX);
    else if (scrollX < 0) await mouse.scrollLeft(-scrollX);
  },

  type: async (text) => {
    await keyboard.type(text);
  },

  wait: async () => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
  },

  move: async (x, y) => {
    await mouse.setPosition(new Point(x, y));
  },

  keypress: async (keys) => {
    const resolved = keys.map(resolveKey);
    const last = resolved[resolved.length - 1];
    if (resolved.length === 1 && last !== undefined) {
      await keyboard.pressKey(last);
      await keyboard.releaseKey(last);
      return;
    }

    for (const key of resolved) await keyboard.pressKey(key);
    for (const key of [...resolved].reverse()) await keyboard.releaseKey(key);
  },

  drag: async (path) => {
    const [first, ...rest] = path;
    if (!first) return;

    await mouse.setPosition(new Point(first[0], first[1]));
    await mouse.pressButton(Button.LEFT);
    try {
      for (const point of rest) {
        await mouse.move(straightTo(new Point(point[0], point[1])));
      }
    } finally {
      await mouse.releaseButton(Button.LEFT);
    }
  },
};

export default computerTool({ computer }) as any;
export { computer };
