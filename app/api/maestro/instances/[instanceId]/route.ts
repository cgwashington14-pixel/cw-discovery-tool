import { NextRequest, NextResponse } from 'next/server';

const ACCOUNT_ID = 'c9c95bda-b3c8-4b7e-84e2-8008269c6c26';
const BASE_URL = 'https://demo.docusign.net';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ instanceId: string }> }
) {
  const { instanceId } = await params;
  const token = req.headers.get('authorization') || req.nextUrl.searchParams.get('token');
  const workflowId = req.nextUrl.searchParams.get('workflowId');

  if (!token) {
    return NextResponse.json({ error: 'Missing authorization token' }, { status: 401 });
  }
  if (!workflowId) {
    return NextResponse.json({ error: 'Missing workflowId query param' }, { status: 400 });
  }

  const bearer = token.startsWith('Bearer ') ? token : `Bearer ${token}`;

  try {
    const res = await fetch(
      `${BASE_URL}/v1/accounts/${ACCOUNT_ID}/maestro/workflows/${workflowId}/instances/${instanceId}`,
      { headers: { Authorization: bearer, 'Content-Type': 'application/json' } }
    );
    const data = await res.json();
    if (!res.ok) {
      return NextResponse.json(data, { status: res.status });
    }
    return NextResponse.json(data);
  } catch (err) {
    console.error('[maestro/instance]', err);
    return NextResponse.json({ error: 'Failed to fetch instance' }, { status: 500 });
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ instanceId: string }> }
) {
  const { instanceId } = await params;
  const token = req.headers.get('authorization');
  const workflowId = req.nextUrl.searchParams.get('workflowId');

  if (!token || !workflowId) {
    return NextResponse.json({ error: 'Missing token or workflowId' }, { status: 400 });
  }

  const bearer = token.startsWith('Bearer ') ? token : `Bearer ${token}`;

  try {
    const res = await fetch(
      `${BASE_URL}/v1/accounts/${ACCOUNT_ID}/maestro/workflows/${workflowId}/instances/${instanceId}`,
      { method: 'DELETE', headers: { Authorization: bearer } }
    );
    if (res.status === 204) return new NextResponse(null, { status: 204 });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch (err) {
    console.error('[maestro/cancel]', err);
    return NextResponse.json({ error: 'Failed to cancel instance' }, { status: 500 });
  }
}
