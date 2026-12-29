import { percent } from "@/lib/format";
import type { Metrics } from "@/lib/schemas";

const SHORT: Record<string, string> = { "Pituitary Macroadenoma": "Pituitary" };

export function ConfusionMatrix({ metrics }: { metrics: Metrics }) {
  const names = metrics.class_names.map((name) => SHORT[name] ?? name);
  return (
    <table className="w-full table-fixed border-separate border-spacing-0.5 text-center text-sm">
      <caption className="mb-3 text-left text-ink-soft">
        Rows are the true class. Columns are the model’s answer. The diagonal is correct.
      </caption>
      <thead>
        <tr>
          <td className="w-[23%]" />
          {names.map((name) => (
            <th key={name} scope="col" className="pb-1 align-bottom text-[0.68rem] font-semibold sm:text-sm">
              {name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {metrics.confusion_matrix.map((row, i) => {
          const total = row.reduce((a, b) => a + b, 0);
          return (
            <tr key={names[i]}>
              <th scope="row" className="pr-1 text-left text-[0.68rem] font-semibold sm:text-sm">
                {names[i]}
              </th>
              {row.map((count, j) => {
                const share = total ? count / total : 0;
                return (
                  <td
                    key={names[j]}
                    title={`${count} of ${total} ${names[i]} scans were read as ${names[j]}`}
                    className="h-14 tabular-nums sm:h-16"
                    style={{
                      background: `color-mix(in oklab, var(--teal-deep) ${Math.round(share * 100)}%, var(--paper))`,
                      color: share > 0.65 ? "#ffffff" : "var(--ink)",
                    }}
                  >
                    <strong className="block text-lg leading-tight">{count}</strong>
                    {percent(share)}
                  </td>
                );
              })}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
