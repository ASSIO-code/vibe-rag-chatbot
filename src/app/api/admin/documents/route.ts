import { NextResponse } from 'next/server';

import { canAccessAdminRoute } from '@/entities/auth';
import type { DocumentSourceType } from '@/entities/document';
import { getCurrentUserSession } from '@/features/auth/server';
import {
  createGeminiEmbedder,
  createSupabaseIngestRepository,
  extractTextFromFile,
  ingestDocument,
  isSupportedDocumentFile,
  listAdminDocuments,
  MAX_FILE_SIZE_BYTES,
  stripHtmlToText,
  validateDocumentInput,
} from '@/features/admin-documents/server';

export async function GET(request: Request) {
  const session = await getCurrentUserSession();
  if (!session) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }
  if (!canAccessAdminRoute(session.role)) {
    return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q') ?? undefined;
    const documents = await listAdminDocuments(query);
    return NextResponse.json({ documents });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '문서 목록 조회 중 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const session = await getCurrentUserSession();
  if (!session) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }
  if (!canAccessAdminRoute(session.role)) {
    return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    const contentType = request.headers.get('content-type') ?? '';
    let sourceType: DocumentSourceType = 'text';
    let rawText = '';
    let url: string | undefined;
    let metadata = {
      title: '',
      category: '',
      department: 'all',
      version: '1.0',
      referenceDate: new Date().toISOString().slice(0, 10),
    };

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file');
      sourceType = 'file';
      metadata = {
        title: String(formData.get('title') ?? ''),
        category: String(formData.get('category') ?? ''),
        department: String(formData.get('department') ?? 'all'),
        version: String(formData.get('version') ?? '1.0'),
        referenceDate: String(
          formData.get('referenceDate') ?? new Date().toISOString().slice(0, 10),
        ),
      };

      if (!(file instanceof File)) {
        return NextResponse.json(
          { error: '업로드할 파일이 필요합니다.' },
          { status: 400 },
        );
      }

      if (!isSupportedDocumentFile(file.name)) {
        return NextResponse.json(
          { error: '지원 형식은 .pdf, .docx, .txt, .md 입니다.' },
          { status: 400 },
        );
      }

      if (file.size > MAX_FILE_SIZE_BYTES) {
        return NextResponse.json(
          { error: '파일 크기는 최대 50MB까지 업로드할 수 있습니다.' },
          { status: 400 },
        );
      }

      const validation = validateDocumentInput({
        sourceType,
        metadata,
      });
      if (!validation.valid) {
        return NextResponse.json(
          { error: validation.errors.join(' ') },
          { status: 400 },
        );
      }

      const buffer = Buffer.from(await file.arrayBuffer());
      rawText = await extractTextFromFile(file.name, buffer);
    } else {
      const body = await request.json();
      sourceType = (body.sourceType ?? 'text') as DocumentSourceType;
      url = body.url ? String(body.url).trim() : undefined;
      rawText = body.content ? String(body.content) : '';
      metadata = {
        title: String(body.title ?? ''),
        category: String(body.category ?? ''),
        department: String(body.department ?? 'all'),
        version: String(body.version ?? '1.0'),
        referenceDate: String(
          body.referenceDate ?? new Date().toISOString().slice(0, 10),
        ),
      };

      const validation = validateDocumentInput({
        sourceType,
        metadata,
        content: sourceType === 'text' ? rawText : undefined,
        url,
      });

      if (!validation.valid) {
        return NextResponse.json(
          { error: validation.errors.join(' ') },
          { status: 400 },
        );
      }

      if (sourceType === 'url' && url) {
        let fetched: Response;
        try {
          fetched = await fetch(url, {
            redirect: 'error',
            signal: AbortSignal.timeout(10_000),
          });
        } catch {
          return NextResponse.json(
            {
              error:
                'URL 문서를 불러오지 못했습니다. (접근 불가, 리다이렉트 또는 시간 초과)',
            },
            { status: 400 },
          );
        }

        if (!fetched.ok) {
          return NextResponse.json(
            { error: `URL 문서를 불러오지 못했습니다. (HTTP ${fetched.status})` },
            { status: 400 },
          );
        }

        const fetchedContentType = fetched.headers.get('content-type') ?? '';
        const bodyText = await fetched.text();
        rawText = fetchedContentType.includes('text/html')
          ? stripHtmlToText(bodyText)
          : bodyText;

        if (!rawText.trim()) {
          return NextResponse.json(
            { error: 'URL에서 추출할 수 있는 텍스트 본문이 없습니다.' },
            { status: 400 },
          );
        }
      }
    }

    const result = await ingestDocument(
      {
        sourceType,
        metadata,
        rawText,
        createdBy: session.userId,
      },
      {
        repository: createSupabaseIngestRepository(),
        embedder: createGeminiEmbedder(),
      },
    );

    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '문서 등록 처리 중 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
