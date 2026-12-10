import nodemailer from "nodemailer";
import { NextResponse } from "next/server";
import { invalidRequest, readJson } from "@/lib/http";
import { contactSchema, emailSchema } from "@/lib/validation";

export const runtime = "nodejs";

type SmtpConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  password: string;
  from: string;
  to: string;
};

function getSmtpConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT);
  const user = process.env.SMTP_USER?.trim();
  const password = process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM_EMAIL?.trim() || user;
  const to = process.env.CONTACT_TO_EMAIL?.trim();
  const secureValue = process.env.SMTP_SECURE?.trim().toLowerCase();

  if (
    !host ||
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !user ||
    !password ||
    !from ||
    !to ||
    (secureValue && secureValue !== "true" && secureValue !== "false") ||
    !emailSchema.safeParse(from).success ||
    !emailSchema.safeParse(to).success
  ) {
    return null;
  }

  return {
    host,
    port,
    secure: secureValue ? secureValue === "true" : port === 465,
    user,
    password,
    from,
    to,
  };
}

export async function POST(request: Request) {
  const parsed = contactSchema.safeParse(await readJson(request));
  if (!parsed.success) {
    return invalidRequest(parsed.error.issues);
  }

  const smtp = getSmtpConfig();
  if (!smtp) {
    console.error(
      "Contact email is not configured. Check the SMTP_* and CONTACT_TO_EMAIL environment variables.",
    );
    return NextResponse.json(
      { error: "The contact service is temporarily unavailable." },
      { status: 503 },
    );
  }

  const transporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    auth: { user: smtp.user, pass: smtp.password },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

  try {
    await transporter.sendMail({
      from: smtp.from,
      to: smtp.to,
      replyTo: parsed.data.email,
      subject: `Contact form: ${parsed.data.subject}`,
      text: [
        `Name: ${parsed.data.name}`,
        `Email: ${parsed.data.email}`,
        "",
        parsed.data.message,
      ].join("\n"),
    });
  } catch (error) {
    console.error("Failed to send contact email.", error);
    return NextResponse.json(
      { error: "Unable to send your message right now. Please try again later." },
      { status: 502 },
    );
  }

  return NextResponse.json({ message: "Your message has been sent." });
}
