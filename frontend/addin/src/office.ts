const mockSelection =
  "The Receiving Party shall treat all information exchanged under this NDA as confidential, whether or not marked as confidential.";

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
    range.load("text");
    await context.sync();
    return range.text.trim();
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
