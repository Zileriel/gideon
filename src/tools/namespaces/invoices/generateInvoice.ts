import { tool } from "@openai/agents";
import { z } from "zod";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as cheerio from "cheerio";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PROJECT_ROOT = path.resolve(__dirname, "../../../../");

const TEMPLATE_PATH = path.join(
  PROJECT_ROOT,
  "assets",
  "invoices",
  "invoice.html",
);

const LOGO_PATH = path.join(
  PROJECT_ROOT,
  "assets",
  "images",
  "hestiq-logo.svg",
);

const COUNTER_PATH = path.join(PROJECT_ROOT, "data", "invoice-counter.json");

function getNextInvoiceNumber(): number {
  fs.mkdirSync(path.dirname(COUNTER_PATH), { recursive: true });

  let lastNumber = 0;

  if (fs.existsSync(COUNTER_PATH)) {
    const data = JSON.parse(fs.readFileSync(COUNTER_PATH, "utf8"));

    lastNumber = data.lastNumber ?? 0;
  }

  const nextNumber = lastNumber + 1;

  fs.writeFileSync(
    COUNTER_PATH,
    JSON.stringify({ lastNumber: nextNumber }, null, 2),
  );

  return nextNumber;
}

export default tool({
  name: "generate_invoice",

  description:
    "Generate an HTML invoice. The invoice number is automatically incremented. The caller provides the invoice details and output path.",

  deferLoading: true,

  parameters: z.object({
    from: z.object({
      name: z.string().optional().default("Austėja Žilaitienė"),
      code: z.string().optional().default("Ind. veiklos kodas: 493188"),
      iban: z.string().optional().default("LT237300010170818873"),
    }),

    to: z.object({
      name: z.string(),
      code: z.string().optional(),
      address: z.string().optional(),
    }),

    date: z.string().optional(),

    services: z
      .array(
        z.object({
          name: z.string(),
          quantity: z.number(),
          price: z.number(),
        }),
      )
      .min(1),

    outputPath: z
      .string()
      .describe(
        "Absolute path where the generated invoice HTML file should be saved.",
      ),
  }),

  execute: async ({ from, to, date, services, outputPath }) => {
    const invoiceNumber = getNextInvoiceNumber();

    const html = fs.readFileSync(TEMPLATE_PATH, "utf8");
    const $ = cheerio.load(html);

    $(".from-name").text(from.name);
    $(".from-code").text(from.code ?? "");
    $(".from-iban").text(from.iban ?? "");

    $(".to-name").text(to.name);
    $(".to-code").text(to.code ?? "");
    $(".to-address").text(to.address ?? "");

    const invoiceDate =
      date ??
      new Date().toLocaleDateString("lt-LT", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      });

    const invoiceId = `SF Nr. ${invoiceNumber.toString().padStart(4, "0")}`;

    $(".series").text(invoiceId);
    $(".date").text(invoiceDate);

    const logoUrl = `file:///${LOGO_PATH.replace(/\\/g, "/")}`;

    $(".logo").attr("src", logoUrl);

    const detailsBody = $(".details-body");

    detailsBody.find(".details-body-item").remove();

    for (const service of services) {
      const total = service.quantity * service.price;

      detailsBody.append(`
        <tr class="details-body-item">
          <td class="column-content service-name">
            ${service.name}
          </td>

          <td class="column-content service-quantity right">
            ${service.quantity}
          </td>

          <td class="column-content service-price right">
            ${service.price.toFixed(2)}
          </td>

          <td class="column-content service-total right">
            ${total.toFixed(2)}
          </td>
        </tr>
      `);
    }

    const total = services.reduce(
      (sum, service) => sum + service.quantity * service.price,
      0,
    );

    $(".suma").text(total.toFixed(2));

    const resolvedOutputPath = path.resolve(outputPath);

    fs.mkdirSync(path.dirname(resolvedOutputPath), { recursive: true });

    fs.writeFileSync(resolvedOutputPath, $.html(), "utf8");

    return JSON.stringify({
      success: true,
      invoiceNumber,
      invoiceId,
      total: total.toFixed(2),
      outputPath: resolvedOutputPath,
    });
  },
});
