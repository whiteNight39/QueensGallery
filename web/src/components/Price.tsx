/** A large Raffin price: a small raised naira sign beside the figures. Body text uses naira() from format.ts. */
export function Price({ amount, className }: { amount: number; className?: string }) {
  return (
    <span className={["num", className].filter(Boolean).join(" ")}>
      <span className="naira">₦</span>
      {amount.toLocaleString("en-NG")}
    </span>
  );
}
