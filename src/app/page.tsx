import { Suspense } from "react";
import { connection } from "next/server";

import { getCurrentUserSession } from "@/features/auth/server";
import { ChatWorkspace } from "@/features/chat";
import { getReadyDocumentCount } from "@/features/chat/server";

interface HomePageProps {
  searchParams: Promise<{ error?: string }>;
}

async function HomeGate({ searchParams }: HomePageProps) {
  await connection();
  const [session, resolvedSearchParams] = await Promise.all([
    getCurrentUserSession(),
    searchParams,
  ]);
  const readyDocumentCount = session ? await getReadyDocumentCount() : 0;

  return (
    <ChatWorkspace
      user={
        session
          ? {
              email: session.email,
              role: session.role,
              department: session.department,
            }
          : null
      }
      readyDocumentCount={readyDocumentCount}
      forbiddenNotice={resolvedSearchParams.error === "forbidden"}
    />
  );
}

export default function HomePage({ searchParams }: HomePageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">
          화면을 불러오고 있습니다...
        </div>
      }
    >
      <HomeGate searchParams={searchParams} />
    </Suspense>
  );
}
