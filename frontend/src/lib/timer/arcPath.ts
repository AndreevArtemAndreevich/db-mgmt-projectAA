export function arcPath(progress: number): string {
  const cx = 100;
  const cy = 100;
  const r = 90;

  // Safari needs a non-empty clip-path to render the inverted text layer.
  if (progress === 0) {
    return "M 100,100 L 100,10 A 90,90 0 0,1 100.0001,10.0 Z";
  }

  const angle = progress * 2 * Math.PI;
  const x = cx + r * Math.cos(angle - Math.PI / 2);
  const y = cy + r * Math.sin(angle - Math.PI / 2);
  const largeArc = progress > 0.5 ? 1 : 0;

  return `M ${cx},${cy} L ${cx},${cy - r} A ${r},${r} 0 ${largeArc},1 ${x},${y} Z`;
}
