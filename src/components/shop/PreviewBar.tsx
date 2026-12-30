export function PreviewBar({ status }: { status: string }) {
  return <p role="status" className="bg-saffron px-4 py-2.5 text-center font-semibold text-ink">{status === 'PUBLISHED' ? 'Admin preview. This page is live.' : `Admin preview. This page is ${status.toLowerCase()} and customers cannot see it.`}</p>;
}
