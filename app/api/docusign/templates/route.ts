import { NextResponse } from 'next/server';

const BASE_URI = process.env.DOCUSIGN_BASE_URI ?? 'https://na3.docusign.net';
const ACCOUNT_ID = process.env.DOCUSIGN_ACCOUNT_ID ?? 'e6ecbed2-05d3-4aa4-8484-2dab16b9eb73';

// Static fallback — reflects the live account snapshot pulled via MCP
const FALLBACK_TEMPLATES = [
  {
    templateId: 'd5758ef3-fcaf-4028-a124-1a401db5c876',
    name: 'Master Service Agreement',
    pageCount: '6',
    lastModified: '2024-11-15T16:04:35.697Z',
    lastUsed: '2025-12-09T16:57:15.427Z',
    shared: true,
    isDocGenTemplate: false,
    emailSubject: 'Complete with DocuSign: MSA.docx',
    owner: 'Lisa Dannewitz',
    folderName: 'Templates',
  },
  {
    templateId: '9dc460be-d351-4939-9fc9-eb14932ed6fd',
    name: 'Employment Offer Letter',
    pageCount: '2',
    lastModified: '2024-01-12T20:39:57.227Z',
    lastUsed: '2024-09-12T14:21:37.617Z',
    shared: true,
    isDocGenTemplate: false,
    emailSubject: 'Please DocuSign Your Employment Offer Letter',
    owner: 'Ryan Cragg',
    folderName: 'Templates',
  },
  {
    templateId: '564e869e-1707-4bef-997c-989000e1e7d1',
    name: 'HR Offer Letter',
    pageCount: '1',
    lastModified: '2023-11-10T18:32:20.343Z',
    lastUsed: '2025-09-24T13:52:08.083Z',
    shared: true,
    isDocGenTemplate: true,
    emailSubject: 'Tally HR Offer Letter for [[Candidate_UserName]]',
    owner: 'Brian Dannewitz',
    folderName: 'Templates',
  },
  {
    templateId: '62b02601-048a-420a-92fa-9401de7c56e8',
    name: 'Account - NDA (EFS)',
    pageCount: '0',
    lastModified: '2023-03-30T20:03:26.310Z',
    lastUsed: '2023-03-30T20:03:26.370Z',
    shared: true,
    isDocGenTemplate: false,
    emailSubject: '',
    owner: 'Jesse Morgan',
    folderName: 'Templates',
  },
  {
    templateId: '5c1f7f9c-0d45-4aa7-b04c-8f62cc3ed345',
    name: 'Contract Request Form',
    pageCount: '1',
    lastModified: '2022-01-05T16:51:30.880Z',
    lastUsed: '2026-03-18T21:51:44.113Z',
    shared: true,
    isDocGenTemplate: false,
    emailSubject: 'Contract Request Form - Submitted by [[Requestor_UserName]]',
    owner: 'Ryan Cragg',
    folderName: 'Templates',
  },
];

export async function GET() {
  const accessToken = process.env.DOCUSIGN_ACCESS_TOKEN;

  if (!accessToken) {
    return NextResponse.json({ templates: FALLBACK_TEMPLATES, source: 'fallback' });
  }

  try {
    const url = `${BASE_URI}/restapi/v2.1/accounts/${ACCOUNT_ID}/templates?order_by=modified&order=desc&count=50`;
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/json',
      },
      next: { revalidate: 60 },
    });

    if (!res.ok) {
      console.error('[docusign/templates] API error', res.status);
      return NextResponse.json({ templates: FALLBACK_TEMPLATES, source: 'fallback' });
    }

    const data = await res.json();
    const templates = (data.envelopeTemplates ?? []).map((t: Record<string, unknown>) => ({
      templateId: t.templateId,
      name: t.name,
      pageCount: t.pageCount,
      lastModified: t.lastModified,
      lastUsed: t.lastUsed,
      shared: t.shared === 'true',
      isDocGenTemplate: t.isDocGenTemplate === 'true',
      emailSubject: (t.emailSubject as string) ?? '',
      owner: (t.owner as Record<string, string>)?.userName ?? '',
      folderName: (t.folderName as string) ?? '',
    }));

    return NextResponse.json({ templates, source: 'live' });
  } catch (err) {
    console.error('[docusign/templates]', err);
    return NextResponse.json({ templates: FALLBACK_TEMPLATES, source: 'fallback' });
  }
}
