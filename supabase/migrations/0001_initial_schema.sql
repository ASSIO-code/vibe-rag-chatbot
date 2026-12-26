-- Enable pgvector extension for semantic search embeddings
create extension if not exists vector;

-- User profiles with role separation
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  department text,
  role text not null default 'employee' check (role in ('employee', 'admin')),
  created_at timestamptz not null default now()
);

-- Documents metadata & lifecycle status
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  source_type text not null check (source_type in ('file', 'url', 'text')),
  status text not null default 'pending' check (status in ('pending', 'processing', 'ready', 'failed')),
  title text not null,
  category text not null,
  department text not null default 'all',
  version text not null default '1.0',
  reference_date date not null default current_date,
  error_message text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Document chunks with pgvector embeddings (default 768 dims for Gemini embeddings; adjust if model differs)
create table if not exists public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  chunk_index integer not null,
  content text not null,
  section text,
  page integer,
  embedding vector(768),
  created_at timestamptz not null default now()
);

create index if not exists idx_document_chunks_document_id
  on public.document_chunks (document_id);

-- Chat conversations
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '새 대화',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Chat messages
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  sources jsonb not null default '[]'::jsonb,
  follow_up_suggestions jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_conversation_id
  on public.messages (conversation_id);

-- Answer feedback
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  rating text not null check (rating in ('up', 'down')),
  reason text,
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.documents enable row level security;
alter table public.document_chunks enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.feedback enable row level security;

-- Helper: check whether the current authenticated user is an admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Profiles: users can read their own profile
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

-- Documents: authenticated users can read; admins can manage
create policy "documents_select_authenticated"
  on public.documents for select
  to authenticated
  using (true);

create policy "documents_insert_admin"
  on public.documents for insert
  to authenticated
  with check (public.is_admin());

create policy "documents_update_admin"
  on public.documents for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "documents_delete_admin"
  on public.documents for delete
  to authenticated
  using (public.is_admin());

-- Document chunks: authenticated users can read; admins can manage
create policy "document_chunks_select_authenticated"
  on public.document_chunks for select
  to authenticated
  using (true);

create policy "document_chunks_insert_admin"
  on public.document_chunks for insert
  to authenticated
  with check (public.is_admin());

create policy "document_chunks_delete_admin"
  on public.document_chunks for delete
  to authenticated
  using (public.is_admin());

-- Conversations: users own their conversations
create policy "conversations_all_own"
  on public.conversations for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Messages: users can access messages in their own conversations
create policy "messages_all_own_conversation"
  on public.messages for all
  to authenticated
  using (
    exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.conversations c
      where c.id = messages.conversation_id
        and c.user_id = auth.uid()
    )
  );

-- Feedback: users own their feedback rows
create policy "feedback_all_own"
  on public.feedback for all
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Semantic similarity search RPC function
create or replace function public.match_document_chunks(
  query_embedding vector(768),
  match_threshold float default 0.5,
  match_count int default 5
)
returns table (
  id uuid,
  document_id uuid,
  title text,
  content text,
  section text,
  page integer,
  similarity float
)
language sql
stable
as $$
  select
    c.id,
    c.document_id,
    d.title,
    c.content,
    c.section,
    c.page,
    1 - (c.embedding <=> query_embedding) as similarity
  from public.document_chunks c
  join public.documents d on d.id = c.document_id
  where d.status = 'ready'
    and c.embedding is not null
    and 1 - (c.embedding <=> query_embedding) > match_threshold
  order by c.embedding <=> query_embedding
  limit match_count;
$$;
