import { NextResponse } from 'next/server';
import { sendEmail } from '@/lib/mail';
import { inquirySchema } from '@/lib/schemas';
import { SITE_ORIGIN } from '@/lib/site';
import { checkRateLimit, getClientIp } from '@/app/api/_lib/rateLimit';
import { readBoundedJsonObject } from '@/app/api/_lib/boundedRequestBody';

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`contact:inquiry:${ip}`, 5, 60 * 60 * 1000);
  if (!limit.ok) {
    return NextResponse.json({ error: 'Too many inquiries. Try again later.' }, { status: 429 });
  }

  try {
    const boundedBody = await readBoundedJsonObject(req, 16 * 1024);
    if (!boundedBody.ok) {
      return NextResponse.json({ error: "Invalid request body" }, { status: boundedBody.reason === "too_large" ? 413 : 400 });
    }

    // Validate request body
    const result = inquirySchema.safeParse(boundedBody.value);
    if (!result.success) {
      return NextResponse.json(
        { error: 'Invalid input', details: result.error.issues },
        { status: 400 }
      );
    }

    const { schoolName, contactPerson, email, phone, service, message } = result.data;
    const schoolNameHtml = escapeHtml(schoolName);
    const contactPersonHtml = escapeHtml(contactPerson);
    const emailHtml = escapeHtml(email);
    const phoneHtml = escapeHtml(phone || "Not provided");
    const serviceHtml = escapeHtml(service);
    const messageHtml = escapeHtml(message).replace(/\r?\n/g, "<br>");

    // 1. Send notification to admin (EduMax Solutions)
    const adminEmailHtml = `
      <h2>New Inquiry Received</h2>
      <p><strong>Service Requested:</strong> ${serviceHtml}</p>
      <p><strong>School Name:</strong> ${schoolNameHtml}</p>
      <p><strong>Contact Person:</strong> ${contactPersonHtml}</p>
      <p><strong>Email:</strong> ${emailHtml}</p>
      <p><strong>Phone:</strong> ${phoneHtml}</p>
      <p><strong>Message:</strong></p>
      <p>${messageHtml}</p>
    `;
    
    await sendEmail(
      'info@edumaxsolutions.com.ng',
      `New Inquiry from ${schoolName} - ${service}`,
      adminEmailHtml
    );

    // 2. Send automated reply to user
    const userEmailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #E11D48;">Thank you for contacting EduMax Solutions!</h2>
        <p>Dear ${contactPersonHtml},</p>
        <p>We have received your inquiry regarding <strong>${schoolNameHtml}</strong>.</p>
        <p>Our team is reviewing your message and will get back to you shortly to discuss how we can help transform your school management.</p>
        <br/>
        <p>Best regards,</p>
        <p><strong>The EduMax Solutions Team</strong></p>
        <p><a href="${SITE_ORIGIN}" style="color: #E11D48;">www.edumaxsolutions.com.ng</a></p>
      </div>
    `;

    await sendEmail(
      email,
      'We received your inquiry - EduMax Solutions',
      userEmailHtml
    );

    return NextResponse.json({ success: true, message: 'Inquiry sent successfully' });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
