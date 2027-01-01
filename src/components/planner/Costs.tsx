import type { CSSProperties } from "react";
import {
  costsOf,
  daysOf,
  type Costs as Sums,
  type Picks,
  type Planner,
  type Slot,
} from "@/lib/planner";
import { dayName, dayTone, money } from "./days";

const baht = (amount: number) => money.format(amount) + " บาท";

// What a plan costs: a row for each day, a column for the tickets and one for everything that is
// paid for apart from them, and the sum of all.
export function Costs({
  planner,
  slots,
  picks,
}: {
  planner: Planner;
  slots: Slot[];
  picks: Picks;
}) {
  const sum = (list: Slot[]) => costsOf(planner, list, picks);
  const all = sum(slots);
  if (!all.tickets && !all.extras.length) return null;
  const days = daysOf(slots);
  const cells = (row: Sums) => (
    <>
      {all.tickets > 0 && (
        <Amount count={row.tickets} unit="ใบ" cost={row.ticketBaht} />
      )}
      {all.extras.map(({ sale }) => {
        const own = row.extras.find((e) => e.sale.name === sale.name);
        return (
          <Amount
            key={sale.name}
            count={own?.count ?? 0}
            unit={sale.unit}
            cost={own?.baht ?? 0}
          />
        );
      })}
    </>
  );
  return (
    <section className="roundCard planCosts">
      <h3>สรุปบัตรและค่าใช้จ่าย</h3>
      <table>
        <thead>
          <tr>
            <th scope="col">วัน</th>
            {all.tickets > 0 && <th scope="col">Ticket</th>}
            {all.extras.map(({ sale }) => (
              <th scope="col" key={sale.name}>
                + {sale.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {days.map((day) => {
            const name = dayName(day);
            return (
              <tr key={day} style={{ "--day": dayTone(name) } as CSSProperties}>
                <th scope="row">{name}</th>
                {cells(sum(slots.filter((s) => s.day === day)))}
              </tr>
            );
          })}
        </tbody>
        {days.length > 1 && (
          <tfoot>
            <tr>
              <th scope="row">รวม {days.length} วัน</th>
              {cells(all)}
            </tr>
          </tfoot>
        )}
      </table>
      {all.total > 0 && (
        <p className="costTotal">
          รวมทั้งหมด{all.about && "ประมาณ"} <strong>{baht(all.total)}</strong>
        </p>
      )}
      <ul>
        {all.ticketBaht > 0 && <li>1 ใบ = {baht(planner.price!)}</li>}
        {all.extras.map(
          ({ sale }) =>
            sale.price && (
              <li key={sale.name}>
                {sale.name} {sale.like && "เริ่มต้น "}
                {baht(sale.price)}/{sale.unit}
                {sale.like && (
                  <>
                    {" "}
                    <span>(อิงราคางาน {sale.like})</span>
                  </>
                )}
              </li>
            ),
        )}
        <li>ไม่รวมสินค้าอื่นในงาน</li>
      </ul>
    </section>
  );
}

function Amount({
  count,
  unit,
  cost,
}: {
  count: number;
  unit: string;
  cost: number;
}) {
  if (!count) return <td className="costNone">–</td>;
  return (
    <td>
      <strong>
        {money.format(count)} {unit}
      </strong>
      {cost > 0 && <small>{baht(cost)}</small>}
    </td>
  );
}
