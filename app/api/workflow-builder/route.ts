import { NextRequest, NextResponse } from 'next/server';

const ACCOUNT_ID = process.env.DOCUSIGN_ACCOUNT_ID ?? 'c9c95bda-b3c8-4b7e-84e2-8008269c6c26';
const BASE_URL = process.env.DOCUSIGN_BASE_URL ?? 'https://api.docusign.com';

export async function GET(req: NextRequest) {
  const token = req.headers.get('authorization');
  if (!token) {
    return NextResponse.json({ error: 'Missing Authorization header.' }, { status: 401 });
  }

  try {
    const res = await fetch(
      `${BASE_URL}/v1/accounts/${ACCOUNT_ID}/maestro/workflows`,
      {
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json(
        { error: data?.message ?? `DocuSign returned ${res.status}`, details: data },
        { status: res.status }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error('[workflow-builder]', err);
    return NextResponse.json({ error: 'Failed to reach DocuSign Maestro API.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const token = req.headers.get('authorization');
  if (!token) {
    return NextResponse.json({ error: 'Missing Authorization header.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { workflowId, ...payload } = body;

    if (!workflowId) {
      return NextResponse.json({ error: 'workflowId is required.' }, { status: 400 });
    }

    const res = await fetch(
      `${BASE_URL}/v1/accounts/${ACCOUNT_ID}/maestro/workflows/${workflowId}/instances`,
      {
        method: 'POST',
        headers: {
          Authorization: token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      }
    );

    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      return NextResponse.json(
        { error: data?.message ?? `DocuSign returned ${res.status}`, details: data },
        { status: res.status }
      );
    }

    return NextResponse.json(data);
  } catch (err) {
    console.error('[workflow-builder]', err);
    return NextResponse.json({ error: 'Failed to trigger workflow.' }, { status: 500 });
  }
}
