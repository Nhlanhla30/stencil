/* ============================================================
   Ownership gate — pure, no I/O.

   planArtistAction() is the single choke point an artist action must
   pass through: it asserts the acting UID owns the booking, THEN runs
   the escrow transition. store.ts calls it inside the Firestore
   transaction, between the read and the writes — so an unauthorized
   action aborts the transaction and writes nothing.

   Keeping the ownership check fused with the escrow call here (rather
   than as a separate, skippable line in store.ts) means the unit test
   below fails loudly if the check is ever removed.
   ============================================================ */

import { applyArtistAction } from "./escrow";
import type { ArtistAction, Booking } from "./types";

/** Throws unless `uid` owns the booking. */
export function assertBookingOwner(booking: Booking, uid: string): void {
  if (booking.artistId !== uid) {
    throw new Error("Not authorized: booking belongs to another artist");
  }
}

/**
 * Assert ownership, then compute the escrow transition. Returns the new
 * booking + ledger entries for the owner; throws (returning nothing) for a
 * mismatched UID or an illegal escrow transition.
 */
export function planArtistAction(booking: Booking, action: ArtistAction, uid: string) {
  assertBookingOwner(booking, uid);
  return applyArtistAction(booking, action);
}
