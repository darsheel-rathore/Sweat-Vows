export default function Loading() {
  return (
    <div role="status" aria-label="Loading">
      <div className="skel" style={{ height: 28, width: '45%' }} />
      <div className="skel" style={{ height: 190 }} />
      <div className="skel" style={{ height: 240 }} />
    </div>
  );
}
