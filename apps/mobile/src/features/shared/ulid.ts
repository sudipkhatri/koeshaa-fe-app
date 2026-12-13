import * as Crypto from "expo-crypto";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

/** A new ULID (48-bit time, 80 random bits) for ids the client creates, such as answers. */
export function newUlid(now: number = Date.now()): string {
  let time = "";
  let remaining = now;
  for (let index = 0; index < 10; index += 1) {
    time = ALPHABET.charAt(remaining % 32) + time;
    remaining = Math.floor(remaining / 32);
  }
  const random = Array.from(Crypto.getRandomBytes(16), (byte) => ALPHABET.charAt(byte % 32));
  return time + random.join("");
}
