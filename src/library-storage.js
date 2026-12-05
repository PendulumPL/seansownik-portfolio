const STORAGE_KEY = "seansownik-items-v1";

function createLibraryStorage(storage) {
  let loaded = false;
  let pendingSnapshot = null;
  let queue = Promise.resolve();

  const enqueue = (snapshot) => {
    const write = queue.catch(() => {}).then(async () => {
      await storage.setItem(STORAGE_KEY, snapshot);
      if (pendingSnapshot === snapshot) pendingSnapshot = null;
    });
    queue = write;
    return write;
  };

  return {
    async load() {
      loaded = false;
      const saved = await storage.getItem(STORAGE_KEY);
      const items = saved === null ? [] : JSON.parse(saved);
      if (!Array.isArray(items) || items.some((item) => !item || typeof item !== "object" || typeof item.title !== "string")) {
        throw new Error("Invalid saved library; original data was not changed.");
      }
      loaded = true;
      return items;
    },
    isReady() { return loaded; },
    save(items) {
      if (!loaded) return Promise.reject(new Error("Saving is blocked until the library has loaded."));
      pendingSnapshot = JSON.stringify(items);
      return enqueue(pendingSnapshot);
    },
    flush() {
      // Opening or backgrounding the app must never replace stored data.
      if (!loaded || pendingSnapshot === null) return Promise.resolve();
      return enqueue(pendingSnapshot);
    }
  };
}

module.exports = { STORAGE_KEY, createLibraryStorage };
