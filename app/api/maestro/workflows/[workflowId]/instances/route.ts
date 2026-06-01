import { NextRequest, NextResponse } from 'next/server';

const ACCOUNT_ID = 'c9c95bda-b3c8-4b7e-84e2-8008269c6c26';
const BASE_URL = 'https://demo.docusign.net';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ workflowId: string }> }
) {
  const { workflowId } = await params;
  const token = req.headers.get('authorization');
  if (!token) {
    return NextResponse.json({ error: 'Missing authorization token' }, { status: 401 });
  }

  const bearer = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  const body = await req.json();

  try {
    const res = await fetch(
      `${BASE_URL}/v1/accounts/${ACCOUNT_ID}/maestro/workflows/${workflowId}/instances`,
      {
        method: 'POST',
        headers: { Authorization: bearer, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(data, { status: res.status });
    }
    return NextResponse.json(data);
  } catch (err) {
    console.error('[maestro/trigger]', err);
    return NextResponse.json({ error: 'Failed to trigger workflow' }, { status: 500 });
  }
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ workflowId: string }> }
) {
  const { workflowId } = await params;
  const token = req.headers.get('authorization') || req.nextUrl.searchParams.get('token');
  if (!token) {
    return NextResponse.json({ error: 'Missing authorization token' }, { status: 401 });
  }

  const bearer = token.startsWith('Bearer ') ? token : `Bearer ${token}`;

  try {
    const res = await fetch(
      `${BASE_URL}/v1/accounts/${ACCOUNT_ID}/maestro/workflows/${workflowId}/instances`,
      { headers: { Authorization: bearer, 'Content-Type': 'application/json' } }
    );
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(data, { status: res.status });
    }
    return NextResponse.json(data);
  } catch (err) {
    console.error('[maestro/instances]', err);
    return NextResponse.json({ error: 'Failed to fetch instances' }, { status: 500 });
  }
}
