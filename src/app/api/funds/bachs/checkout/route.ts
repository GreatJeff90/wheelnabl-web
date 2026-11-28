import { NextResponse } from 'next/server';

interface BachsResponse {
  checkout_url?: string;
  url?: string;
  link?: string;
  data?: {
    checkout_url?: string;
    url?: string;
  };
  id?: string;
  detail?: string;
  message?: string;
  error?: string;
}

export async function POST(req: Request) {
  try {
    const { amount, email, userId } = await req.json();

    if (!amount || Number(amount) < 100) {
      return NextResponse.json(
        { error: 'Minimum top-up is ₦100' },
        { status: 400 }
      );
    }

    const apiKey = process.env.BACHS_SECRET_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Bachs secret key missing in .env.local' },
        { status: 500 }
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    const isSandbox =
      apiKey.startsWith('sk_test_') ||
      apiKey.startsWith('sk_sandbox_') ||
      apiKey.includes('sandbox');

    const host = isSandbox
      ? 'https://sandbox-api.bachs.io'
      : 'https://api.bachs.io';

    const customerEmail = email || 'resident@gulfestate.ng';

    // Bachs Standard Hosted Checkout payload
    // According to error: Provide exactly one pricing source: 'pricing'
    const payload = {
      customer: {
        email: customerEmail,
        name: 'Wheelnabl Resident',
      },
      // Using 'pricing' object as required by the error message
      pricing: {
        amount: String(Number(amount) * 100), // Bachs now requires amount as a STRING
        currency: 'NGN',
      },
      settlement: 'NGN',
      title: 'Wheelnabl Transit Wallet Top-Up',
      description: 'Gulf Estate EV transit credits',
      success_url: `${appUrl}/dashboard?payment=success&amount=${amount}`,
      cancel_url: `${appUrl}/dashboard?payment=cancelled`,
      metadata: {
        user_id: String(userId || ''),
        type: 'wallet_topup',
      },
    };

    // Try the most standard Bachs hosted checkout endpoint first
    // Docs: https://docs.bachs.io — endpoint format is /v1/checkout-sessions (hyphenated)
    const endpoints = [
      // Most common: v1/checkout-sessions (hyphenated, per Bachs docs)
      `${host}/v1/checkout-sessions`,
      // Alternative: v1/checkouts
      `${host}/v1/checkouts`,
      // Fallback: .well-known or root
      `${host}/.well-known/bachs`,
      // Root health check
      `${host}/`,
    ];

    let lastError: string | null = null;
    let lastOkResponse: any = null;

    for (const url of endpoints) {
      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify(payload),
        });

        const data = (await response.json()) as BachsResponse;

        if (response.ok) {
          lastOkResponse = data;
          const checkoutUrl =
            data.checkout_url ||
            data.url ||
            data.link ||
            data.data?.checkout_url ||
            data.data?.url;

          if (checkoutUrl) {
            return NextResponse.json({ checkoutUrl });
          }
        } else {
          // Even non-200 responses may contain useful data
          lastError = data.message || data.detail || data.error || JSON.stringify(data) || `HTTP ${response.status}`;
          console.warn(`[Bachs API] ${url} → ${response.status}:`, data);

          // If it's a 400, return the exact Bachs error to the client immediately for debugging
          if (response.status === 400) {
            return NextResponse.json(
              { error: `Bachs 400 Error: ${JSON.stringify(data)}` },
              { status: 400 }
            );
          }
        }
      } catch (e) {
        // Network-level error (e.g., DNS failure, connection refused)
        lastError = e instanceof Error ? e.message : String(e);
        console.warn(`[Bachs API] ${url} → network error:`, e);
      }
    }

    // If we got a successful response but no checkout URL, surface the raw result
    if (lastOkResponse) {
      return NextResponse.json({
        checkoutUrl: null,
        rawResponse: lastOkResponse
      });
    }

    // If Bachs API fails or returns non-200, output error details for debugging
    if (lastError) {
      return NextResponse.json(
        { error: `Bachs API error: ${lastError}` },
        { status: 502 }
      );
    }

    // Absolute fallback — return empty so the caller knows nothing was found
    return NextResponse.json({
      error: 'Bachs API: no response from any endpoint. Check that your LIVE key is activated in the Bachs dashboard and the merchant API is enabled.',
      rawResponse: null
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Internal error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}