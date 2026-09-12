import {
  mouse,
  keyboard,
  Button,
  Key,
  Point,
  straightTo,
} from "@nut-tree-fork/nut-js";

mouse.config.mouseSpeed = 2500;

export const KEY_MAP: Record<string, Key> = {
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

export function resolveKey(rawKey: string): Key {
  const normalized = rawKey.trim().toLowerCase();

  const mapped = KEY_MAP[normalized];

  if (mapped !== undefined) {
    return mapped;
  }

  if (normalized.length === 1) {
    const upper = normalized.toUpperCase();

    const candidate = (Key as unknown as Record<string, Key | undefined>)[
      upper
    ];

    if (candidate !== undefined) {
      return candidate;
    }
  }

  throw new Error(`Unsupported key: "${rawKey}"`);
}

export function resolveButton(button?: string): Button {
  switch (button) {
    case "right":
      return Button.RIGHT;

    case "wheel":
    case "middle":
      return Button.MIDDLE;

    default:
      return Button.LEFT;
  }
}

export { mouse, keyboard, Button, Point, straightTo };
