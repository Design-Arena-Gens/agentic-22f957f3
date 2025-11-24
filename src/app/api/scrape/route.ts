import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

type Instruction = {
  label: string;
  selector: string;
  attribute: string;
};

type ScrapePayload = {
  url: string;
  instructions: Instruction[];
};

const DESKTOP_USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 13_4) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/127.0.0.0 Safari/537.36";

const toErrorResponse = (message: string, status = 400) =>
  NextResponse.json({ success: false, error: message }, { status });

const normalizeAttribute = (attribute: string) => {
  if (!attribute) return "text";
  if (attribute === "text" || attribute === "html" || attribute === "href" || attribute === "src") {
    return attribute;
  }
  if (attribute.startsWith("attribute:")) {
    const custom = attribute.replace("attribute:", "").trim();
    return custom.length > 0 ? `attribute:${custom}` : "text";
  }
  return attribute;
};

const extractValues = (selector: string, attribute: string, $: cheerio.CheerioAPI): string[] => {
  const nodes = $(selector);
  if (!nodes.length) return [];

  return nodes
    .map((_, element) => {
      const current = $(element);
      switch (attribute) {
        case "text":
          return current.text().trim();
        case "html":
          return current.html()?.trim() ?? "";
        default: {
          if (attribute.startsWith("attribute:")) {
            const attrName = attribute.replace("attribute:", "");
            return current.attr(attrName)?.trim() ?? "";
          }
          return current.attr(attribute)?.trim() ?? "";
        }
      }
    })
    .get()
    .filter((value) => value.length > 0);
};

export async function POST(request: Request) {
  const startedAt = Date.now();

  let data: ScrapePayload;
  try {
    data = (await request.json()) as ScrapePayload;
  } catch {
    return toErrorResponse("Invalid JSON payload.");
  }

  if (!data?.url) {
    return toErrorResponse("Missing target URL.");
  }

  if (!Array.isArray(data.instructions) || data.instructions.length === 0) {
    return toErrorResponse("Provide at least one scraping instruction.");
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(data.url);
  } catch {
    return toErrorResponse("URL is not valid.");
  }

  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    return toErrorResponse("Only HTTP(S) URLs are supported.");
  }

  const sanitizedInstructions = data.instructions.map((instruction) => ({
    label: instruction.label?.trim() || instruction.selector,
    selector: instruction.selector?.trim(),
    attribute: normalizeAttribute(instruction.attribute?.trim() ?? "text"),
  }));

  if (sanitizedInstructions.some((item) => !item.selector)) {
    return toErrorResponse("Each instruction must include a CSS selector.");
  }

  let response: Response;
  try {
    response = await fetch(parsedUrl.toString(), {
      headers: {
        "User-Agent": DESKTOP_USER_AGENT,
        Accept:
          "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Cache-Control": "no-cache",
      },
      redirect: "follow",
    });
  } catch (fetchError) {
    const message =
      fetchError instanceof Error ? fetchError.message : "Failed to reach target URL.";
    return toErrorResponse(`Network error: ${message}`, 502);
  }

  if (!response.ok) {
    return toErrorResponse(`Target returned HTTP ${response.status}`, response.status);
  }

  const contentLength = response.headers.get("content-length");
  let html: string;
  try {
    html = await response.text();
  } catch {
    return toErrorResponse("Unable to read response content.", 502);
  }

  const $ = cheerio.load(html);
  const logs: string[] = [
    `Fetched ${parsedUrl.href} (${response.status})`,
    `Found ${sanitizedInstructions.length} extraction step(s).`,
  ];

  const results = sanitizedInstructions.map((instruction) => {
    const values = extractValues(instruction.selector, instruction.attribute, $);
    logs.push(
      `Selector "${instruction.selector}" (${instruction.attribute}) → ${values.length} match(es)`,
    );
    return {
      label: instruction.label,
      selector: instruction.selector,
      attribute: instruction.attribute,
      values,
    };
  });

  const duration = Date.now() - startedAt;

  return NextResponse.json({
    success: true,
    payload: {
      metadata: {
        url: parsedUrl.href,
        fetchedAt: new Date().toISOString(),
        durationMs: duration,
        contentLength: contentLength ? Number(contentLength) : null,
      },
      results,
      logs,
    },
  });
}
