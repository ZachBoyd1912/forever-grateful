export const metadata = { title: 'Cookie policy — Forever Grateful', robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main style={{ maxWidth: 720, margin: '0 auto', padding: '48px 24px', lineHeight: 1.6 }}>
      <h1>Cookie policy</h1>
      <p>Last updated 1 October 2026.</p>
      <p>This site counts visits without cookies. Everything else is optional and off until you switch it on. <button type="button" data-zb-privacy>Open privacy choices</button></p>
      <ul>
        <li><code>zb-consent</code> (essential, 180 days): your privacy choice.</li>
        <li><code>zb-vid</code>, <code>zb-visit</code> (optional, 12 months): visitor id and visit count, if you allow recognition.</li>
        <li>Session replay (optional, 30 days) and heatmaps (90 days): how you move around the page, typing hidden, if you allow recording.</li>
      </ul>
      <p>Change or withdraw any time with Privacy choices in the footer. See the <a href="/privacy">privacy policy</a>.</p>
      <p><a href="/">← Back</a></p>
    </main>
  );
}
