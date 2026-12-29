// Vercel serverless function: sends the contact form through Resend.
// The API key is read from Vercel's environment variables and never reaches the browser.
const TO = 'keziasarakuriakose@gmail.com';
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const body = req.body && typeof req.body === 'object' ? req.body : {};
  const text = (v) => (typeof v === 'string' ? v.trim() : '');
  const name = text(body.name).replace(/\s+/g, ' ');
  const email = text(body.email);
  const message = text(body.message);

  // Hidden field that people never see. Automated spam tends to fill it in.
  if (text(body.website)) return res.status(400).json({ error: 'Message rejected' });

  if (name.length < 2 || name.length > 100 || email.length > 200 || !EMAIL.test(email) || message.length < 10 || message.length > 5000) {
    return res.status(400).json({ error: 'Invalid form data' });
  }
  if (!process.env.RESEND_API_KEY) {
    console.error('RESEND_API_KEY is not set');
    return res.status(500).json({ error: 'Email is not set up' });
  }

  try {
    const reply = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Portfolio <onboarding@resend.dev>',
        to: [TO],
        reply_to: email,
        subject: `Portfolio enquiry from ${name}`,
        text: `${message}\n\n${name}\n${email}`,
      }),
    });
    if (!reply.ok) {
      console.error('Resend error', reply.status, await reply.text());
      return res.status(502).json({ error: 'Could not send' });
    }
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Resend request failed', error);
    return res.status(502).json({ error: 'Could not send' });
  }
}
