import OpenAIClient from "openai";
import fs from "node:fs";
import type { FilePurpose } from "openai/resources";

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
}
