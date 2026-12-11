/**
 * Wstrzykuje dane strukturalne (JSON-LD) do strony.
 * Renderowane server-side w treści dokumentu.
 */
export default function JsonLd({ data }: { data: object | object[] }) {
  const items = Array.isArray(data) ? data : [data];
  return (
    <>
      {items.map((item, i) => (
        <script
          key={i}
          type="application/ld+json"
          // Dane pochodzą z zaufanego źródła (CMS/konfiguracja), nie z inputu użytkownika.
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item) }}
        />
      ))}
    </>
  );
}
