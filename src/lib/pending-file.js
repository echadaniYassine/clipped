// Hands the chosen image from the Home page to the Editor page.
// It stays in this module's memory (client-side navigation keeps it): the file
// is never uploaded, stored or put in the URL. A reload of /editor forgets it.
let pending = null;

export function setPendingFile(file) {
  pending = file;
}

export function takePendingFile() {
  const file = pending;
  pending = null;
  return file;
}
