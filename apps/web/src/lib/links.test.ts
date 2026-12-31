import { expect, it } from "vite-plus/test";
import { scannedPath } from "./links.ts";

const ORIGIN = "https://wegzoll.example.org";

it("follows invite and pairing codes of this site", () => {
  expect(scannedPath(`${ORIGIN}/m/ABCDEFGH`, ORIGIN)).toBe("/m/ABCDEFGH");
  expect(scannedPath(`${ORIGIN}/pair/token?match=ABCDEFGH`, ORIGIN)).toBe(
    "/pair/token?match=ABCDEFGH",
  );
});

it("rejects everything else", () => {
  expect(scannedPath("https://elsewhere.example.org/m/ABCDEFGH", ORIGIN)).toBeNull();
  expect(scannedPath(`${ORIGIN}/api/rpc`, ORIGIN)).toBeNull();
  expect(scannedPath("just text", ORIGIN)).toBeNull();
});
