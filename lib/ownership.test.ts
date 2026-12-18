import { describe, it, expect } from "vitest";
import { assertBookingOwner, planArtistAction } from "./ownership";
import type { Booking } from "./types";

const OWNER = "art_owner";
const OTHER = "art_other";

function confirmedBooking(artistId: string): Booking {
  return {
    id: "bk_1",
    ref: "ST-OWN01",
    artistId,
    client: { name: "Client", email: "c@example.com", phone: "+27 82 000 0000" },
    type: "Custom piece",
    size: "Medium",
    placement: "Forearm",
    preferredSlot: "Tue 14 Jul · 11:00",
    brief: "test",
    status: "confirmed",
    deposit: { state: "held", amount: 500, bookingFee: 35 },
    createdAt: 1000,
    updatedAt: 1000,
  };
}

describe("assertBookingOwner", () => {
  it("throws when the UID does not own the booking", () => {
    expect(() => assertBookingOwner(confirmedBooking(OWNER), OTHER)).toThrow(/not authorized/i);
  });
  it("passes when the UID owns the booking", () => {
    expect(() => assertBookingOwner(confirmedBooking(OWNER), OWNER)).not.toThrow();
  });
});

describe("planArtistAction — ownership gate before escrow", () => {
  it("rejects an artist acting on another artist's booking, returning nothing", () => {
    let result: unknown = "sentinel";
    expect(() => {
      result = planArtistAction(confirmedBooking(OWNER), "complete", OTHER);
    }).toThrow(/not authorized/i);
    // Nothing is returned on rejection — the caller has no booking/ledger to write.
    expect(result).toBe("sentinel");
  });

  it("returns the correct transition for the owner", () => {
    const { booking, ledger } = planArtistAction(confirmedBooking(OWNER), "complete", OWNER);
    expect(booking.status).toBe("completed");
    expect(booking.deposit.state).toBe("released");
    expect(ledger).toHaveLength(1);
    expect(ledger[0].event).toBe("deposit_released");
    expect(ledger[0].amount).toBe(500);
  });

  it("still enforces escrow legality for the owner (illegal transition throws)", () => {
    // 'accept' is illegal from 'confirmed' — ownership passing must not bypass escrow.
    expect(() => planArtistAction(confirmedBooking(OWNER), "accept", OWNER)).toThrow();
  });
});
