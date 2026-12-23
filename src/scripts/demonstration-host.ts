/**
 * Tells if the server of the browser demonstration answers.
 *
 * A frame from another origin fires `load` for the demonstration and for the
 * error page of the browser alike, and its resource timing does not tell them
 * apart. A request without a body does: it fails only when no answer arrives.
 * An answer that is a block page of a proxy is not detected.
 */
export function demonstrationAnswers(address: string): Promise<boolean> {
  return fetch(address, {
    method: "HEAD",
    mode: "no-cors",
    credentials: "omit",
  }).then(
    () => true,
    () => false,
  );
}
