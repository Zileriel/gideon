import OpenAIClient from "openai";
import fs from "node:fs";
import type { FilePurpose } from "openai/resources";
import { IMAGES_PATH, IMAGE_GENERATION_MODEL } from "../config.js";
import path from "node:path";

export default class OpenAI {
  private static readonly client = new OpenAIClient();

  /* -------------------------------------------------------------------------- */
  /*                                   Getters                                  */
  /* -------------------------------------------------------------------------- */

  static get images() {
    return this.client.images;
  }

  static get responses() {
    return this.client.responses;
  }

  static get files() {
    return this.client.files;
  }

  static get vectorStores() {
    return this.client.vectorStores;
  }

  static get audio() {
    return this.client.audio;
  }

  /* -------------------------------------------------------------------------- */
  /*                                   Methods                                  */
  /* -------------------------------------------------------------------------- */

  static async createFile(
    filePath: string,
    purpose: FilePurpose = "user_data",
  ) {
    let result;
    if (filePath.startsWith("http://") || filePath.startsWith("https://")) {
      const res = await fetch(filePath);
      const buffer = await res.arrayBuffer();
      const urlParts = filePath.split("/");
      const fileName = urlParts[urlParts.length - 1] ?? "downloaded_file";
      const file = new File([buffer], fileName);
      result = await this.files.create({
        file: file,
        purpose,
      });
    } else {
      const fileContent = fs.createReadStream(filePath);
      result = await this.files.create({
        file: fileContent,
        purpose,
      });
    }
    return result.id;
  }

  static async uploadFile(vectorStoreID: string, fileId: string) {
    return await this.vectorStores.files.create(vectorStoreID, {
      file_id: fileId,
    });
  }

  static async createVectorStore(name: string) {
    return await this.vectorStores.create({ name });
  }

  static async generateImage(prompt: string, model = IMAGE_GENERATION_MODEL) {
    const result = await this.client.images.generate({
      model,
      prompt,
    });

    const buffer = result.data?.[0]?.b64_json;

    if (!buffer) {
      throw new Error("Image generation returned no image data.");
    }

    const image = Buffer.from(buffer, "base64");

    const filePath = path.join(IMAGES_PATH, `gideon-${Date.now()}.png`);

    fs.mkdirSync(IMAGES_PATH, { recursive: true });
    fs.writeFileSync(filePath, image);

    return {
      image,
      path: filePath,
    };
  }
}
