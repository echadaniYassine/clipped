// Hands the chosen image from the Home page to the Editor page.
// It stays in this module's memory (client-side navigation keeps it): the file
// is never uploaded, stored or put in the URL. A reload of /editor forgets it.
let pending = null;

export function setPendingFile(file) {
  pending = file;
}

// Not cleared on read: React may run a state initializer twice in development.
export function getPendingFile() {
  return pending;
}
