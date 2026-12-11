import { useEffect, useState } from 'react';
import { Box, Button, Flex, Typography, Alert, SingleSelect, SingleSelectOption } from '@strapi/design-system';
import { Download } from '@strapi/icons';
import { Page, useFetchClient } from '@strapi/strapi/admin';
import pluginId from '../pluginId';

interface EventRow {
  documentId: string;
  title: string;
  startDate: string;
  paid: number;
}

async function downloadCsv(
  get: (url: string, config?: object) => Promise<{ data: Blob; headers?: Record<string, string> }>,
  path: string,
  fallbackName: string
) {
  const res = await get(path, { responseType: 'blob' });
  const blob = res.data as Blob;
  const disposition =
    (res.headers?.['content-disposition'] as string | undefined) ??
    (res.headers?.['Content-Disposition'] as string | undefined);
  const match = disposition?.match(/filename="([^"]+)"/);
  const filename = match?.[1] ?? fallbackName;

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const HomePage = () => {
  const { get } = useFetchClient();
  const [events, setEvents] = useState<EventRow[]>([]);
  const [eventId, setEventId] = useState<string>('');
  const [busy, setBusy] = useState<'participants' | 'payments' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    get(`/${pluginId}/events`)
      .then((res: { data: { data: EventRow[] } }) => {
        setEvents(res.data.data);
        if (res.data.data[0]) setEventId(res.data.data[0].documentId);
      })
      .catch(() => setError('Nie udało się wczytać listy wydarzeń.'));
  }, [get]);

  async function onExport(kind: 'participants' | 'payments') {
    if (!eventId) return;
    setError(null);
    setBusy(kind);
    try {
      await downloadCsv(get as never, `/${pluginId}/${kind}.csv?event=${eventId}`, `${kind}.csv`);
    } catch (e) {
      console.error(e);
      setError('Nie udało się pobrać pliku.');
    } finally {
      setBusy(null);
    }
  }

  return (
    <Page.Main>
      <Page.Title>Eksporty</Page.Title>
      <Box padding={8}>
        <Typography variant="alpha" as="h1">
          Eksporty zgłoszeń
        </Typography>
        <Box paddingTop={2} paddingBottom={6}>
          <Typography textColor="neutral600">
            Eksport obejmuje wyłącznie <strong>opłacone</strong> zgłoszenia wybranego wydarzenia. Pliki CSV
            (średnik, UTF-8) otwierają się poprawnie w Excelu.
          </Typography>
        </Box>

        {error && (
          <Box paddingBottom={4}>
            <Alert closeLabel="Zamknij" variant="danger" onClose={() => setError(null)}>
              {error}
            </Alert>
          </Box>
        )}

        <Box paddingBottom={6} style={{ maxWidth: 520 }}>
          <SingleSelect
            label="Wydarzenie"
            value={eventId}
            onChange={(v: string | number) => setEventId(String(v))}
          >
            {events.map((e) => (
              <SingleSelectOption key={e.documentId} value={e.documentId}>
                {`${e.title} (${(e.startDate ?? '').slice(0, 10)}) — opłacone: ${e.paid}`}
              </SingleSelectOption>
            ))}
          </SingleSelect>
        </Box>

        <Flex gap={4}>
          <Button
            startIcon={<Download />}
            loading={busy === 'participants'}
            disabled={busy !== null || !eventId}
            onClick={() => onExport('participants')}
          >
            Lista uczestników (CSV)
          </Button>
          <Button
            startIcon={<Download />}
            loading={busy === 'payments'}
            disabled={busy !== null || !eventId}
            onClick={() => onExport('payments')}
            variant="secondary"
          >
            Zestawienie wpłat (CSV)
          </Button>
        </Flex>
      </Box>
    </Page.Main>
  );
};

export default HomePage;
