import { NextResponse } from "next/server";
import { connectToDB } from "@/app/_utils/mongodb";
import Artist from "@/models/Artist";
import { sendMail } from "@/lib/mailer";
import { artistEnquiryEmail } from "@/emails/artistEnquiry";

export const runtime = "nodejs";

function clean(value, max = 200) {
  return String(value ?? "").trim().slice(0, max);
}

// Emails an enquiry to the artist when an admin clicks "Send Enquiry" on the
// Enquiries dashboard. Protected by the Clerk middleware like every /api route.
export async function POST(req) {
  const body = await req.json().catch(() => ({}));

  const linkid = clean(body.linkid, 150);
  if (!linkid) {
    return NextResponse.json({ sent: false, error: "Missing artist" }, { status: 400 });
  }

  const enquiry = {
    name: clean(body.name, 100),
    email: clean(body.email, 150),
    contact: clean(body.contact, 20),
    eventType: clean(body.eventType, 100),
    eventDate: clean(body.eventDate, 50),
    location: clean(body.location),
    address: clean(body.address),
    budget: clean(body.budget, 30),
  };

  try {
    await connectToDB();
    const artist = await Artist.findOne({ linkid }).lean();
    if (!artist) {
      return NextResponse.json({ sent: false, error: "Artist not found" }, { status: 404 });
    }
    if (!artist.email) {
      return NextResponse.json({ sent: false, error: "Artist has no email address" }, { status: 422 });
    }

    const { subject, html, text } = artistEnquiryEmail({
      artistName: artist.name,
      enquiry,
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://gigsar.com",
      premium: Boolean(body.premium),
    });

    await sendMail({
      to: artist.email,
      bcc: process.env.ENQUIRY_BCC_EMAIL || undefined,
      replyTo: enquiry.email || undefined,
      subject,
      html,
      text,
    });

    return NextResponse.json({ sent: true, to: artist.email });
  } catch (error) {
    console.error("Error emailing enquiry to artist:", error);
    return NextResponse.json(
      { sent: false, error: error.message || "Failed to send email" },
      { status: 502 }
    );
  }
}
