import { computerTool, type Computer } from "@openai/agents";
import {
  mouse,
  keyboard,
  Button,
  Key,
  Point,
  straightTo,
} from "@nut-tree-fork/nut-js";
import screenshotDesktop from "screenshot-desktop";

/* -------------------------------------------------------------------------- */
/*                                   Config                                   */
/* -------------------------------------------------------------------------- */

mouse.config.mouseSpeed = 2500;

const KEY_MAP: Record<string, Key> = {
  enter: Key.Enter,
  return: Key.Enter,
  tab: Key.Tab,
  space: Key.Space,
  backspace: Key.Backspace,
  delete: Key.Delete,
  escape: Key.Escape,
  esc: Key.Escape,
  up: Key.Up,
  down: Key.Down,
  left: Key.Left,
  right: Key.Right,
  arrowup: Key.Up,
  arrowdown: Key.Down,
  arrowleft: Key.Left,
  arrowright: Key.Right,
  home: Key.Home,
  end: Key.End,
  pageup: Key.PageUp,
  pagedown: Key.PageDown,
  insert: Key.Insert,
  capslock: Key.CapsLock,
  ctrl: Key.LeftControl,
  control: Key.LeftControl,
  alt: Key.LeftAlt,
  shift: Key.LeftShift,
  cmd: Key.LeftSuper,
  command: Key.LeftSuper,
  meta: Key.LeftSuper,
  win: Key.LeftSuper,
  windows: Key.LeftSuper,
  f1: Key.F1,
  f2: Key.F2,
  f3: Key.F3,
  f4: Key.F4,
  f5: Key.F5,
  f6: Key.F6,
  f7: Key.F7,
  f8: Key.F8,
  f9: Key.F9,
  f10: Key.F10,
  f11: Key.F11,
  f12: Key.F12,
};

//#region Helper Functions

function resolveKey(rawKey: string): Key {
  const normalized = rawKey.trim().toLowerCase();
  const mapped = KEY_MAP[normalized];
  if (mapped !== undefined) return mapped;

  if (normalized.length === 1) {
    const upper = normalized.toUpperCase();
    const candidate = (Key as unknown as Record<string, Key | undefined>)[
      upper
    ];
    if (candidate !== undefined) return candidate;
  }

  throw new Error(`Unsupported key: "${rawKey}"`);
}

function resolveButton(button?: string): Button {
  switch (button) {
    case "right":
      return Button.RIGHT;
    case "wheel":
    case "middle":
      return Button.MIDDLE;
    case "back":
    case "forward":
    case "left":
    default:
      return Button.LEFT;
  }
}

//#endregion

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
