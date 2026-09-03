import notifier from "node-notifier";
import type { NotificationOptions } from "../types/notification.js";

export class Notifications {
  static async notify(options: NotificationOptions): Promise<void> {
    if (process.platform !== "win32") {
      throw new Error("NotificationService can only run on Windows.");
    }

    await new Promise<void>((resolve, reject) => {
      notifier.notify(
        {
          title: options.title,
          message: options.body,
          icon: options.icon,
          sound: options.sound ?? false,
          wait: options.wait ?? false,
          appID: "Gideon",
        },
        (error) => {
          if (error) {
            reject(error);
            return;
          }

          resolve();
        },
      );
    });
  }
}
