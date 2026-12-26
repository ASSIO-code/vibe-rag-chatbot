import { NextResponse } from 'next/server';

import { canAccessAdminRoute } from '@/entities/auth';
import { deleteAdminDocument } from '@/features/admin-documents/server';
import { getCurrentUserSession } from '@/features/auth/server';

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const session = await getCurrentUserSession();
  if (!session) {
    return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 });
  }
  if (!canAccessAdminRoute(session.role)) {
    return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    if (!id?.trim()) {
      return NextResponse.json({ error: '문서 ID가 필요합니다.' }, { status: 400 });
    }

    await deleteAdminDocument(id);
    return NextResponse.json({ deleted: true, id });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : '문서 삭제 중 오류가 발생했습니다.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
