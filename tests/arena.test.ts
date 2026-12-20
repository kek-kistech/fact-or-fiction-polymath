import { describe, expect, it } from "vitest";
import { arenaError, formatLeft, normalizeRoomCode, ordinal, roomLink, timeLeft } from "../src/platform/arena";

describe("arena helpers", () => {
  it("ordinal", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101, 111].map(ordinal)).toEqual(["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st", "111th"]);
  });
  it("timeLeft corrects for clock skew", () => {
    // Server is 5 s ahead of this device.
    const fetchedAt = Date.parse("2026-12-19T10:00:00Z");
    expect(timeLeft("2026-12-19T10:01:05Z", "2026-12-19T10:00:05Z", fetchedAt, fetchedAt)).toBe(60_000);
    expect(timeLeft("2026-12-19T10:00:00Z", "2026-12-19T10:00:05Z", fetchedAt, fetchedAt)).toBe(0);
  });
  it("formatLeft", () => {
    expect(formatLeft(0)).toBe("closed");
    expect(formatLeft(48_400)).toBe("48s");
    expect(formatLeft(365_000)).toBe("6m 05s");
    expect(formatLeft(86_400_000 - 1)).toBe("23h 59m");
    expect(formatLeft(3_660_000)).toBe("1h 01m");
  });
  it("arenaError maps codes and keeps sentences", () => {
    expect(arenaError(new Error("name_taken"))).toBe("That name is taken. Try another.");
    expect(arenaError(new Error("Can't reach the server."))).toBe("Can't reach the server.");
    expect(arenaError(new Error("weird_code"))).toBe("Something went wrong. Please try again.");
  });
  it("room codes and links", () => {
    expect(normalizeRoomCode(" kx7-q2m ")).toBe("KX7Q2M");
    expect(normalizeRoomCode("abcdefgh")).toBe("ABCDEF");
    expect(roomLink("https://x.io/app/", "KX7Q2M")).toBe("https://x.io/app/?room=KX7Q2M");
    expect(roomLink("https://x.io/app", "KX7Q2M")).toBe("https://x.io/app/?room=KX7Q2M");
  });
});
