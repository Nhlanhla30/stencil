"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { destroySession, getSession, requireArtist } from "@/lib/auth";
import { createArtist, createBookingRequest, getArtistById, getBooking, markDepositPaid, performArtistAction } from "@/lib/store";
import type { ArtistAction } from "@/lib/types";

/* Client submits the booking form on an artist's public page (no account) */
export async function submitBookingRequest(formData: FormData) {
  const artistSlug = String(formData.get("artistSlug") || "");
  const booking = await createBookingRequest({
    artistSlug,
    client: {
      name: String(formData.get("name") || "").slice(0, 120),
      email: String(formData.get("email") || "").slice(0, 200),
      phone: String(formData.get("phone") || "").slice(0, 30),
    },
    type: String(formData.get("type") || "Custom piece"),
    size: String(formData.get("size") || "Medium"),
    placement: String(formData.get("placement") || "").slice(0, 60),
    preferredSlot: String(formData.get("preferredSlot") || "").slice(0, 120),
    brief: String(formData.get("brief") || "").slice(0, 4000),
  });
  redirect(`/b/${booking.id}`);
}

/* Artist acts on a booking from the dashboard. The acting UID comes from the
   verified session — never from the browser — and performArtistAction checks
   it owns the booking inside the transaction. */
export async function dashboardAction(formData: FormData) {
  const { uid } = await requireArtist();
  const bookingId = String(formData.get("bookingId") || "");
  const action = String(formData.get("action") || "") as ArtistAction;
  await performArtistAction(bookingId, action, uid);
  revalidatePath("/dashboard");
  revalidatePath(`/b/${bookingId}`);
}

/* Simulated checkout: client "pays" the deposit (clients have no accounts) */
export async function simulatePayDeposit(formData: FormData) {
  const bookingId = String(formData.get("bookingId") || "");
  const booking = await getBooking(bookingId);
  if (!booking) throw new Error("Booking not found");
  await markDepositPaid(bookingId);
  revalidatePath("/dashboard");
  redirect(`/b/${bookingId}?paid=1`);
}

/* ---------------- auth ---------------- */

const OnboardingSchema = z.object({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9-]{3,30}$/, "3–30 chars: lowercase letters, numbers and hyphens only"),
  name: z.string().trim().min(1, "Required").max(120),
  studio: z.string().trim().min(1, "Required").max(120),
  area: z.string().trim().min(1, "Required").max(120),
  instagram: z.string().trim().min(1, "Required").max(60),
  bio: z.string().trim().min(1, "Required").max(1000),
  styles: z.string().trim().min(1, "Add at least one style").max(200),
  depositAmount: z.coerce.number().int("Whole Rand only").positive("Must be positive").max(50000, "Too high"),
  hourlyRate: z.coerce.number().int("Whole Rand only").positive("Must be positive").max(100000, "Too high"),
});

export type ProfileFormState = { error?: string; fieldErrors?: Record<string, string[] | undefined> };

/* Onboarding: create the artist profile with id = Auth UID, active:false
   (pending approval). Used with useActionState from the onboarding form. */
export async function createArtistProfile(_prev: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const session = await getSession();
  if (!session) redirect("/login");

  const parsed = OnboardingSchema.safeParse({
    slug: String(formData.get("slug") ?? ""),
    name: String(formData.get("name") ?? ""),
    studio: String(formData.get("studio") ?? ""),
    area: String(formData.get("area") ?? ""),
    instagram: String(formData.get("instagram") ?? ""),
    bio: String(formData.get("bio") ?? ""),
    styles: String(formData.get("styles") ?? ""),
    depositAmount: formData.get("depositAmount"),
    hourlyRate: formData.get("hourlyRate"),
  });
  if (!parsed.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  // Already onboarded (e.g. double submit) — go to the dashboard.
  if (await getArtistById(session.uid)) redirect("/dashboard");

  const d = parsed.data;
  const styles = d.styles.split(",").map((s) => s.trim()).filter(Boolean);
  try {
    await createArtist({
      id: session.uid, // doc id = Firebase Auth UID
      slug: d.slug,
      name: d.name,
      studio: d.studio,
      area: d.area,
      styles,
      bio: d.bio,
      depositAmount: d.depositAmount,
      hourlyRate: d.hourlyRate,
      instagram: d.instagram,
      active: false, // pending approval — booking link stays hidden until flipped to true
    });
  } catch {
    return { error: `The handle "/a/${d.slug}" is already taken. Pick another.`, fieldErrors: { slug: ["Already taken"] } };
  }
  redirect("/dashboard");
}

/* Log out: revoke refresh tokens and clear the session cookie. */
export async function logout() {
  await destroySession();
  redirect("/");
}
