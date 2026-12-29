import { percent } from "@/lib/format";
import type { Metrics } from "@/lib/schemas";

export function ClassTable({ classes }: { classes: Metrics["classes"] }) {
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Results for each class">
      <table className="w-full min-w-[34rem] text-left">
        <thead className="border-b-2 border-ink align-bottom">
          <tr>
            <th scope="col" className="py-2 pr-4">Class</th>
            <th scope="col" className="px-3 py-2 text-right">Found (recall)</th>
            <th scope="col" className="px-3 py-2 text-right">Right when named (precision)</th>
            <th scope="col" className="px-3 py-2 text-right">F1</th>
            <th scope="col" className="px-3 py-2 text-right">AUC</th>
            <th scope="col" className="py-2 pl-3 text-right">Test scans</th>
          </tr>
        </thead>
        <tbody>
          {classes.map((item) => (
            <tr key={item.name} className="border-b border-line tabular-nums">
              <th scope="row" className="py-3 pr-4 font-semibold">{item.name}</th>
              <td className="px-3 py-3 text-right">{percent(item.recall)}</td>
              <td className="px-3 py-3 text-right">{percent(item.precision)}</td>
              <td className="px-3 py-3 text-right">{item.f1.toFixed(2)}</td>
              <td className="px-3 py-3 text-right">{item.roc.auc.toFixed(2)}</td>
              <td className="py-3 pl-3 text-right">{item.support}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
