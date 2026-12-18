import assert from "node:assert/strict";
import { test } from "node:test";
import { readFavorites, saveFavorite } from "./favorites.ts";

function sharedStorage() {
  const values = new Map<string, string>();
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
  };
}

test("independent tabs can star and unstar without replacing unrelated choices", () => {
  const storage = sharedStorage();
  const names = ["agnoster", "blinks"];
  saveFavorite(storage, "agnoster", true);
  saveFavorite(storage, "blinks", true);
  assert.deepEqual(readFavorites(storage, names), new Set(names));

  saveFavorite(storage, "agnoster", false);
  assert.deepEqual(readFavorites(storage, names), new Set(["blinks"]));
});

test("explicit choices override legacy favorites without resurrecting removed stars", () => {
  const storage = sharedStorage();
  const names = ["agnoster", "blinks"];
  storage.setItem("omz-gallery.favorites", '["agnoster","missing"]');
  assert.deepEqual(readFavorites(storage, names), new Set(["agnoster"]));

  saveFavorite(storage, "agnoster", false);
  saveFavorite(storage, "blinks", true);
  assert.deepEqual(readFavorites(storage, names), new Set(["blinks"]));

  storage.setItem("omz-gallery.favorites", "invalid");
  assert.deepEqual(readFavorites(storage, names), new Set(["blinks"]));
});
