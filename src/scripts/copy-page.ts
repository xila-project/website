/*
 * "Copy page" copies the Markdown file of the page (decision record 0042). The
 * theme copies the source of the page, where a component is only its name and a
 * table can be a template without values.
 */
for (const button of document.querySelectorAll(".copy-page-action")) {
  const label = button.querySelector("span")!;
  const name = label.textContent;
  // The label is the answer, so a screen reader must announce its change.
  label.setAttribute("aria-live", "polite");
  button.addEventListener("click", async () => {
    // The clipboard gets a promise: Safari refuses a write after a request.
    // Without a limit, a server that does not answer gives the reader no result.
    const text = fetch(
      new URL("index.md", location.origin + location.pathname),
      { signal: AbortSignal.timeout(10_000) },
    )
      .then((response) => (response.ok ? response.text() : Promise.reject()))
      .then((markdown) => new Blob([markdown], { type: "text/plain" }));
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ "text/plain": text }),
      ]);
      label.textContent = "Copied";
    } catch {
      label.textContent = "Copy failed";
    }
    setTimeout(() => (label.textContent = name), 2000);
  });
}
