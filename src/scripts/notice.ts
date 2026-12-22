let timer = 0;

/** Says something at the foot of the page, to screen readers too, for a few seconds. */
export function notify(message: string): void {
  const notice = document.querySelector("#notice");
  if (!notice) return;
  notice.textContent = message;
  window.clearTimeout(timer);
  timer = window.setTimeout(() => (notice.textContent = ""), 4000);
}

export async function copy(text: string, message: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    notify(message);
  } catch {
    notify("Your browser refused the copy. Select the text and copy it by hand.");
  }
}

export function download(content: BlobPart, type: string, name: string): void {
  const address = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement("a"), { href: address, download: name });
  link.click();
  window.setTimeout(() => {
    URL.revokeObjectURL(address);
  }, 1000);
}

/** The element a script cannot work without. */
export function need<T extends Element>(selector: string, kind: abstract new () => T): T {
  const element = document.querySelector(selector);
  if (!(element instanceof kind)) throw new Error(`Missing ${selector}`);
  return element;
}
