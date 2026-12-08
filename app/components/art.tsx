const labels: Record<string, string> = {
  milk: "MILK", salt: "SALT", atta: "ATTA", oil: "OIL", maggi: "NOODLES",
  curd: "DAHI", oats: "OATS", biscuits: "BISCUITS", bread: "BREAD", rice: "RICE",
  apples: "APPLES", honey: "HONEY", coffee: "COFFEE"
};

export function ProductArt({ kind, name }: { kind: string; name: string }) {
  return (
    <div className={`product-art art-${labels[kind] ? kind : "generic"}`} aria-hidden="true">
      <span className="pack"><span className="pack-mark" /><b>{labels[kind] ?? name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}</b><span className="pack-rule" /></span>
    </div>
  );
}
