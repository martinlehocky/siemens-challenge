const mockSelection =
  "The Receiving Party shall treat all information exchanged under this NDA as confidential, whether or not marked as confidential.";

const mockDocument = [
  "Counterparty: Hartstem Ltd.",
  "Mutual Non-Disclosure Agreement",
  "The Receiving Party shall treat all information exchanged under this NDA as confidential, whether or not marked as confidential.",
  "The Receiving Party may disclose Confidential Information to affiliates only with prior written consent.",
  "Upon request, the Receiving Party must destroy all copies including backups and provide a signed certificate.",
  "Any contractual penalty shall be capped at EUR 75,000 per breach and EUR 225,000 in aggregate.",
  "The confidentiality obligations continue for three years.",
].join("\n\n");

export function isMockOffice() {
  const params = new URLSearchParams(window.location.search);
  return (
    params.get("office") === "mock" ||
    typeof Office === "undefined" ||
    typeof Word === "undefined"
  );
}

export async function initializeOffice() {
  if (isMockOffice()) return;

  await new Promise<void>((resolve) => {
    Office.onReady(() => resolve());
  });
}

export async function readSelectedText() {
  if (isMockOffice()) return mockSelection;

  return Word.run(async (context) => {
    const range = context.document.getSelection();
    const ooxml = readOoxml(range);
    range.load("text");
    await context.sync();
    return normalizeReviewText(textFromOoxml(ooxml?.value) || range.text);
  });
}

export async function readDocumentText() {
  if (isMockOffice()) return mockDocument;

  return Word.run(async (context) => {
    const body = context.document.body;
    const ooxml = readOoxml(body);
    body.load("text");
    await context.sync();
    return normalizeReviewText(textFromOoxml(ooxml?.value) || body.text);
  });
}

export async function insertTextAfterSelection(text: string) {
  if (isMockOffice()) {
    window.localStorage.setItem("livebook:lastInsertedText", text);
    return;
  }

  await Word.run(async (context) => {
    const range = context.document.getSelection();
    range.insertText(`\n${text}\n`, Word.InsertLocation.after);
    await context.sync();
  });
}

function readOoxml(source: unknown): { value: string } | null {
  const candidate = source as { getOoxml?: () => { value: string } };
  if (typeof candidate.getOoxml !== "function") return null;
  try {
    return candidate.getOoxml();
  } catch {
    return null;
  }
}

function textFromOoxml(ooxml: string | undefined) {
  if (!ooxml?.trim()) return "";
  const parser = new DOMParser();
  const packageDocument = parser.parseFromString(ooxml, "application/xml");
  if (packageDocument.querySelector("parsererror")) return "";

  const documentXml = extractDocumentXml(packageDocument) ?? ooxml;
  const wordDocument = parser.parseFromString(documentXml, "application/xml");
  if (wordDocument.querySelector("parsererror")) return "";

  return normalizeReviewText(
    Array.from(wordDocument.getElementsByTagNameNS("*", "body"))
      .flatMap(blocksFromNode)
      .join("\n\n"),
  );
}

function extractDocumentXml(packageDocument: Document) {
  const parts = Array.from(packageDocument.getElementsByTagNameNS("*", "part"));
  const documentPart = parts.find((part) => {
    const name = part.getAttribute("pkg:name") ?? part.getAttribute("name") ?? "";
    return name === "/word/document.xml";
  });
  const xmlData = documentPart?.getElementsByTagNameNS("*", "xmlData")[0];
  const document = xmlData?.getElementsByTagNameNS("*", "document")[0];
  return document ? new XMLSerializer().serializeToString(document) : null;
}

function blocksFromNode(node: Element): string[] {
  return Array.from(node.children).flatMap((child) => {
    if (child.localName === "p") {
      const paragraph = paragraphText(child);
      return paragraph ? [paragraph] : [];
    }
    if (child.localName === "tbl") {
      const table = tableText(child);
      return table ? [table] : [];
    }
    if (child.children.length > 0) return blocksFromNode(child);
    return [];
  });
}

function paragraphText(paragraph: Element) {
  return normalizeInlineText(
    Array.from(paragraph.getElementsByTagNameNS("*", "t"))
      .map((node) => node.textContent ?? "")
      .join(""),
  );
}

function tableText(table: Element) {
  const rows = Array.from(table.children)
    .filter((child) => child.localName === "tr")
    .map((row, rowIndex) => {
      const cells = Array.from(row.children)
        .filter((child) => child.localName === "tc")
        .map((cell) => blocksFromNode(cell).join(" ").trim())
        .filter(Boolean);
      return cells.length ? `Table row ${rowIndex + 1}: ${cells.join(" | ")}` : "";
    })
    .filter(Boolean);
  return rows.join("\n");
}

function normalizeInlineText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function normalizeReviewText(value: string) {
  return value
    .replace(/\r/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter(Boolean)
    .join("\n\n");
}
