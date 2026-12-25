import 'dotenv/config';
import express from 'express';
import path from 'path';
import crypto from 'crypto';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Ephemeral fallback secret used only for signed preview checkout verification when Razorpay keys are unset
const previewSigningKey = crypto.randomBytes(32).toString('hex');

const pincodeSchema = z.object({
  pincode: z.string().regex(/^[1-9][0-9]{5}$/, 'Please enter a valid 6-digit Indian PIN code'),
});

const createPaymentSchema = z.object({
  amountInRupees: z.number().finite().positive().max(5000000),
  orderNumber: z.string().min(4).max(40).regex(/^[A-Za-z0-9\-_]+$/),
  paymentMethod: z.enum(['UPI', 'Razorpay', 'Card', 'NetBanking', 'COD']),
});

const verifyPaymentSchema = z.object({
  orderId: z.string().min(4).max(120),
  paymentId: z.string().min(4).max(120),
  signature: z.string().min(8).max(200),
  mode: z.enum(['razorpay', 'preview']),
});

function estimateDelivery(pincode: string) {
  const prefix2 = Number(pincode.slice(0, 2));
  const prefix3 = Number(pincode.slice(0, 3));

  if (prefix3 >= 509 && prefix3 <= 509) {
    return { serviceable: true, etaDays: '2–3 business days', codAvailable: true, zone: 'Telangana (Gadwal Region Dispatch)' };
  }
  if (prefix2 >= 50 && prefix2 <= 53) {
    return { serviceable: true, etaDays: '3–4 business days', codAvailable: true, zone: 'Telangana & Andhra Pradesh' };
  }
  if ([11, 40, 56, 60, 70].includes(prefix2)) {
    return { serviceable: true, etaDays: '4–5 business days', codAvailable: true, zone: 'Metro Express Air' };
  }
  if (prefix2 >= 50 && prefix2 <= 69) {
    return { serviceable: true, etaDays: '4–6 business days', codAvailable: true, zone: 'South India Network' };
  }
  if (prefix2 >= 11 && prefix2 <= 85) {
    return { serviceable: true, etaDays: '5–7 business days', codAvailable: true, zone: 'All-India Insured Courier' };
  }
  return { serviceable: false, etaDays: 'Unavailable', codAvailable: false, zone: 'Remote / Unserviceable' };
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    });
  });

  app.post('/api/pincode', (req, res) => {
    const parsed = pincodeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid PIN code' });
      return;
    }
    const result = estimateDelivery(parsed.data.pincode);
    res.json({ pincode: parsed.data.pincode, ...result });
  });

  app.post('/api/payments/create-order', async (req, res) => {
    const parsed = createPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid payment order request' });
      return;
    }

    const { amountInRupees, orderNumber, paymentMethod } = parsed.data;
    if (paymentMethod === 'COD') {
      res.json({
        mode: 'cod',
        orderId: `COD-${orderNumber}`,
        amountPaise: Math.round(amountInRupees * 100),
        currency: 'INR',
      });
      return;
    }

    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    const amountPaise = Math.round(amountInRupees * 100);

    if (keyId && keySecret) {
      try {
        const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
        const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Basic ${authHeader}`,
          },
          body: JSON.stringify({
            amount: amountPaise,
            currency: 'INR',
            receipt: orderNumber,
          }),
        });

        if (!rzpRes.ok) {
          res.status(502).json({ error: 'Payment gateway could not initialize order.' });
          return;
        }
        const data = (await rzpRes.json()) as { id: string; amount: number; currency: string };
        res.json({
          mode: 'razorpay',
          keyId,
          orderId: data.id,
          amountPaise: data.amount,
          currency: data.currency,
        });
        return;
      } catch {
        res.status(502).json({ error: 'Unable to reach payment gateway.' });
        return;
      }
    }

    // Clearly labeled test-mode order when Razorpay environment keys are not configured
    const testOrderId = `order_preview_${orderNumber}`;
    const testPaymentId = `pay_preview_${crypto.randomBytes(6).toString('hex')}`;
    const expectedSignature = crypto
      .createHmac('sha256', previewSigningKey)
      .update(`${testOrderId}|${testPaymentId}`)
      .digest('hex');

    res.json({
      mode: 'preview',
      orderId: testOrderId,
      previewPaymentId: testPaymentId,
      previewSignature: expectedSignature,
      amountPaise,
      currency: 'INR',
      notice: 'Online payment gateway credentials are not configured; payment is recorded as Pending verification.',
    });
  });

  app.post('/api/payments/verify', (req, res) => {
    const parsed = verifyPaymentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ verified: false, error: 'Malformed verification payload' });
      return;
    }

    const { orderId, paymentId, signature, mode } = parsed.data;
    const secret = mode === 'razorpay' ? process.env.RAZORPAY_KEY_SECRET?.trim() : previewSigningKey;
    if (!secret) {
      res.status(400).json({ verified: false, error: 'Payment verification key unavailable' });
      return;
    }

    const expectedHex = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expectedHex, 'utf8');
    const matches = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

    if (!matches) {
      res.status(400).json({ verified: false, error: 'Signature mismatch' });
      return;
    }

    res.json({
      verified: true,
      mode,
      reference: paymentId,
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Ushodaya Handlooms server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
