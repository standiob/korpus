/**
 * Klient REST API Strapi.
 * Odczyt treści publicznych nie wymaga tokenu; operacje na zgłoszeniach
 * używają STRAPI_API_TOKEN (tylko po stronie serwera).
 */

/** Adres API Strapi (serwer→CMS). W Dockerze: http://cms:1337 */
const STRAPI_URL = process.env.STRAPI_URL ?? "http://localhost:1337";
/**
 * Publiczny bazowy URL mediów (/uploads/…).
 * Nie może być hostname’em prywatnym (cms, localhost) bez dangerouslyAllowLocalIP —
 * Next/Image blokuje optymalizację z prywatnych IP → ikona uszkodzonego pliku.
 */
const STRAPI_MEDIA_URL =
  process.env.STRAPI_MEDIA_URL?.replace(/\/$/, "") ||
  process.env.NEXT_PUBLIC_STRAPI_URL?.replace(/\/$/, "") ||
  STRAPI_URL;
const STRAPI_API_TOKEN = process.env.STRAPI_API_TOKEN;

export interface StrapiMedia {
  url: string;
  alternativeText?: string | null;
  width?: number;
  height?: number;
}

export interface EventOption {
  id?: number;
  name: string;
  price: number | string;
  description?: string | null;
}

export interface Category {
  documentId: string;
  name: string;
  slug: string;
  description?: string | null;
  parent?: Category | null;
}

export interface KorpusEvent {
  documentId: string;
  title: string;
  slug: string;
  startDate: string;
  endDate?: string | null;
  location?: string | null;
  excerpt?: string | null;
  description?: string | null;
  regulations?: string | null;
  cover?: StrapiMedia | null;
  attachments?: (StrapiMedia & { name?: string })[] | null;
  registrationEnabled: boolean;
  registrationOpen?: string | null;
  registrationClose?: string | null;
  participantLimit?: number | null;
  maxParticipantsPerOrder?: number | null;
  options: EventOption[];
  askBirthDate?: boolean;
  askTeamName?: boolean;
  teamNameLabel?: string | null;
  confirmationNote?: string | null;
}

export interface Post {
  documentId: string;
  title: string;
  slug: string;
  date: string;
  excerpt?: string | null;
  content?: string | null;
  cover?: StrapiMedia | null;
  showCover?: boolean | null;
  categories?: Category[];
  event?: Pick<KorpusEvent, "documentId" | "title" | "slug"> | null;
}

export interface Page {
  documentId: string;
  title: string;
  path: string;
  content?: string | null;
  cover?: StrapiMedia | null;
  showTitle?: boolean | null;
  attachments?: (StrapiMedia & { name?: string })[] | null;
}

export interface Participant {
  firstName: string;
  lastName: string;
  birthDate?: string | null;
  option: string;
  priceGr?: number | null;
}

export interface Registration {
  documentId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  city?: string | null;
  teamName?: string | null;
  notes?: string | null;
  participants?: Participant[];
  participantsCount?: number | null;
  paymentStatus: "pending" | "paid" | "expired" | "cancelled";
  amountGr?: number | null;
  paymentProvider?: string | null;
  paymentId?: string | null;
  paidAt?: string | null;
  wantsInvoice: boolean;
  invoiceName?: string | null;
  invoiceNip?: string | null;
  invoiceAddress?: string | null;
  invoiceEmail?: string | null;
  event?: KorpusEvent | null;
}

interface StrapiListResponse<T> {
  data: T[];
  meta: { pagination?: { total: number } };
}

interface StrapiSingleResponse<T> {
  data: T;
}

function buildQuery(params: Record<string, string | number | undefined>) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) sp.set(k, String(v));
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

async function request<T>(
  path: string,
  {
    auth = false,
    method = "GET",
    body,
    revalidate = 60,
  }: {
    auth?: boolean;
    method?: string;
    body?: unknown;
    revalidate?: number | false;
  } = {}
): Promise<T | null> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    if (!STRAPI_API_TOKEN) {
      console.warn("[strapi] Brak STRAPI_API_TOKEN — operacja pominięta:", path);
      return null;
    }
    headers.Authorization = `Bearer ${STRAPI_API_TOKEN}`;
  }

  try {
    const res = await fetch(`${STRAPI_URL}/api${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      ...(method === "GET" && revalidate !== false
        ? { next: { revalidate } }
        : { cache: "no-store" as const }),
    });
    if (!res.ok) {
      console.warn(`[strapi] ${method} ${path} -> ${res.status}`);
      return null;
    }
    return (await res.json()) as T;
  } catch {
    // CMS niedostępny — strona renderuje treści zastępcze
    console.warn(`[strapi] CMS nieosiągalny (${method} ${path})`);
    return null;
  }
}

export function mediaUrl(media?: StrapiMedia | null): string | null {
  if (!media?.url) return null;
  if (media.url.startsWith("http")) return media.url;
  return `${STRAPI_MEDIA_URL}${media.url}`;
}

// ---------- Treści publiczne ----------

const EVENT_POPULATE = {
  "populate[cover]": "true",
  "populate[attachments]": "true",
  "populate[options]": "true",
};

/** Wydarzenia nadchodzące/trwające (do listy zapisów i strony głównej). */
export async function getUpcomingEvents(limit = 50): Promise<KorpusEvent[]> {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const res = await request<StrapiListResponse<KorpusEvent>>(
    `/events${buildQuery({
      ...EVENT_POPULATE,
      "filters[$or][0][startDate][$gte]": since,
      "filters[$or][1][endDate][$gte]": since,
      sort: "startDate:asc",
      "pagination[pageSize]": limit,
    })}`,
    { revalidate: 30 }
  );
  return res?.data ?? [];
}

export async function getEventBySlug(slug: string, fresh = false): Promise<KorpusEvent | null> {
  const res = await request<StrapiListResponse<KorpusEvent>>(
    `/events${buildQuery({
      ...EVENT_POPULATE,
      "filters[slug][$eq]": slug,
      "pagination[pageSize]": 1,
    })}`,
    { revalidate: fresh ? false : 30 }
  );
  return res?.data?.[0] ?? null;
}

export async function getEventSlugs(): Promise<{ slug: string; updatedAt?: string }[]> {
  const res = await request<StrapiListResponse<{ slug: string; updatedAt?: string }>>(
    `/events${buildQuery({ "fields[0]": "slug", "fields[1]": "updatedAt", "pagination[pageSize]": 300 })}`
  );
  return res?.data ?? [];
}

export async function getPosts(opts: {
  page?: number;
  pageSize?: number;
  categorySlug?: string;
}): Promise<{ posts: Post[]; pageCount: number; total: number }> {
  const res = await request<StrapiListResponse<Post>>(
    `/posts${buildQuery({
      sort: "date:desc",
      "pagination[page]": opts.page ?? 1,
      "pagination[pageSize]": opts.pageSize ?? 10,
      "populate[cover]": "true",
      "populate[categories]": "true",
      "fields[0]": "title",
      "fields[1]": "slug",
      "fields[2]": "date",
      "fields[3]": "excerpt",
      ...(opts.categorySlug ? { "filters[categories][slug][$eq]": opts.categorySlug } : {}),
    })}`
  );
  const p = (res?.meta as { pagination?: { pageCount?: number; total?: number } } | undefined)
    ?.pagination;
  return { posts: res?.data ?? [], pageCount: p?.pageCount ?? 1, total: p?.total ?? 0 };
}

export async function getPost(slug: string, dateFrom: string, dateTo: string): Promise<Post | null> {
  const res = await request<StrapiListResponse<Post>>(
    `/posts${buildQuery({
      "filters[slug][$eq]": slug,
      "filters[date][$gte]": dateFrom,
      "filters[date][$lt]": dateTo,
      "populate[cover]": "true",
      "populate[categories]": "true",
      "populate[event][fields][0]": "title",
      "populate[event][fields][1]": "slug",
      "pagination[pageSize]": 1,
    })}`
  );
  return res?.data?.[0] ?? null;
}

/** Wszystkie wpisy (tylko pola do adresu URL) — sitemap. */
export async function getPostUrls(): Promise<{ slug: string; date: string }[]> {
  const out: { slug: string; date: string }[] = [];
  for (let page = 1; page <= 20; page++) {
    const res = await request<StrapiListResponse<{ slug: string; date: string }>>(
      `/posts${buildQuery({
        "fields[0]": "slug",
        "fields[1]": "date",
        sort: "date:desc",
        "pagination[page]": page,
        "pagination[pageSize]": 300,
      })}`
    );
    const data = res?.data ?? [];
    out.push(...data);
    if (data.length < 300) break;
  }
  return out;
}

export async function getCategory(slug: string): Promise<Category | null> {
  const res = await request<StrapiListResponse<Category>>(
    `/categories${buildQuery({
      "filters[slug][$eq]": slug,
      "populate[parent]": "true",
      "pagination[pageSize]": 1,
    })}`
  );
  return res?.data?.[0] ?? null;
}

export async function getPage(path: string): Promise<Page | null> {
  const res = await request<StrapiListResponse<Page>>(
    `/pages${buildQuery({
      "filters[path][$eq]": path,
      "populate[cover]": "true",
      "populate[attachments]": "true",
      "pagination[pageSize]": 1,
    })}`
  );
  return res?.data?.[0] ?? null;
}

export async function getPagePaths(): Promise<string[]> {
  const res = await request<StrapiListResponse<{ path: string }>>(
    `/pages${buildQuery({ "fields[0]": "path", "pagination[pageSize]": 300 })}`
  );
  return (res?.data ?? []).map((p) => p.path).filter(Boolean);
}

// ---------- Zgłoszenia (wyłącznie server-side, token API) ----------

/**
 * Liczba miejsc zajętych w wydarzeniu: suma uczestników ze zgłoszeń oczekujących
 * na płatność i opłaconych. null = CMS niedostępny.
 */
export async function countTakenPlaces(eventDocumentId: string): Promise<number | null> {
  let total = 0;
  for (let page = 1; page <= 50; page++) {
    const res = await request<StrapiListResponse<{ participantsCount?: number | null }>>(
      `/registrations?filters[event][documentId][$eq]=${eventDocumentId}` +
        `&filters[paymentStatus][$in][0]=pending&filters[paymentStatus][$in][1]=paid` +
        `&fields[0]=participantsCount&pagination[page]=${page}&pagination[pageSize]=300`,
      { auth: true, revalidate: false }
    );
    if (!res) return null;
    for (const r of res.data) total += r.participantsCount ?? 1;
    if (res.data.length < 300) break;
  }
  return total;
}

export async function createRegistration(
  data: Record<string, unknown>
): Promise<Registration | null> {
  const res = await request<StrapiSingleResponse<Registration>>(`/registrations`, {
    auth: true,
    method: "POST",
    body: { data },
  });
  return res?.data ?? null;
}

export async function updateRegistration(
  documentId: string,
  data: Record<string, unknown>
): Promise<Registration | null> {
  const res = await request<StrapiSingleResponse<Registration>>(
    `/registrations/${documentId}?populate[participants]=true&populate[event]=true`,
    { auth: true, method: "PUT", body: { data } }
  );
  return res?.data ?? null;
}

export async function getRegistrationByPaymentId(
  paymentId: string
): Promise<Registration | null> {
  const res = await request<StrapiListResponse<Registration>>(
    `/registrations?filters[paymentId][$eq]=${encodeURIComponent(paymentId)}` +
      `&populate[participants]=true&populate[event]=true&pagination[pageSize]=1`,
    { auth: true, revalidate: false }
  );
  return res?.data?.[0] ?? null;
}

/**
 * Anuluje inne zgłoszenia `pending` tej samej osoby kontaktowej na to samo wydarzenie,
 * żeby podwójne wysłanie formularza / ponowna próba płatności nie blokowały miejsc.
 */
export async function cancelOtherPendingRegistrations(opts: {
  eventDocumentId: string;
  email: string;
  exceptDocumentId?: string;
}): Promise<number> {
  const res = await request<StrapiListResponse<Registration>>(
    `/registrations?filters[event][documentId][$eq]=${opts.eventDocumentId}` +
      `&filters[email][$eqi]=${encodeURIComponent(opts.email)}` +
      `&filters[paymentStatus][$eq]=pending` +
      `&fields[0]=paymentStatus&pagination[pageSize]=50`,
    { auth: true, revalidate: false }
  );
  let cancelled = 0;
  for (const reg of res?.data ?? []) {
    if (opts.exceptDocumentId && reg.documentId === opts.exceptDocumentId) continue;
    const ok = await updateRegistration(reg.documentId, { paymentStatus: "cancelled" });
    if (ok) cancelled += 1;
  }
  return cancelled;
}
