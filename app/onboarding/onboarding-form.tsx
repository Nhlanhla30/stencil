"use client";

import { useActionState } from "react";
import { createArtistProfile, type ProfileFormState } from "@/app/actions";

const INITIAL: ProfileFormState = {};

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <p className="mt-1 font-mono text-[11px] text-flashred">{errors[0]}</p>;
}

export default function OnboardingForm() {
  const [state, formAction, pending] = useActionState(createArtistProfile, INITIAL);
  const fe = state.fieldErrors ?? {};

  return (
    <form action={formAction} className="mt-6 flash-card p-6">
      <span className="tick-b" />

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className="field-label">Your name</label>
          <input id="name" name="name" required className="text-input" placeholder="Thandi Mokoena" />
          <FieldError errors={fe.name} />
        </div>
        <div>
          <label htmlFor="slug" className="field-label">Booking handle (your link: /a/…)</label>
          <input id="slug" name="slug" required className="text-input" placeholder="thandi" />
          <FieldError errors={fe.slug} />
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="studio" className="field-label">Studio</label>
          <input id="studio" name="studio" required className="text-input" placeholder="Blackline Collective" />
          <FieldError errors={fe.studio} />
        </div>
        <div>
          <label htmlFor="area" className="field-label">Area</label>
          <input id="area" name="area" required className="text-input" placeholder="Braamfontein, JHB" />
          <FieldError errors={fe.area} />
        </div>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="instagram" className="field-label">Instagram</label>
          <input id="instagram" name="instagram" required className="text-input" placeholder="@thandi.ink" />
          <FieldError errors={fe.instagram} />
        </div>
        <div>
          <label htmlFor="styles" className="field-label">Styles (comma-separated)</label>
          <input id="styles" name="styles" required className="text-input" placeholder="Fine line, Blackwork" />
          <FieldError errors={fe.styles} />
        </div>
      </div>

      <div className="mt-5">
        <label htmlFor="bio" className="field-label">Bio</label>
        <textarea id="bio" name="bio" rows={3} required className="text-input" placeholder="What you do, how you work, what to bring…" />
        <FieldError errors={fe.bio} />
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="depositAmount" className="field-label">Deposit (R)</label>
          <input id="depositAmount" name="depositAmount" type="number" min={1} step={1} required className="text-input" placeholder="500" />
          <FieldError errors={fe.depositAmount} />
        </div>
        <div>
          <label htmlFor="hourlyRate" className="field-label">Hourly rate (R)</label>
          <input id="hourlyRate" name="hourlyRate" type="number" min={1} step={1} required className="text-input" placeholder="1100" />
          <FieldError errors={fe.hourlyRate} />
        </div>
      </div>

      {state.error && <p className="mt-5 font-mono text-xs text-flashred">{state.error}</p>}

      <button type="submit" disabled={pending} className="btn-primary mt-6 w-full">
        {pending ? "Creating…" : "Create my profile"}
      </button>
      <p className="mt-3 text-center font-mono text-[11px] text-inksoft">
        New profiles start pending — your booking link goes live once Stencil approves it.
      </p>
    </form>
  );
}
