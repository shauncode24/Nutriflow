import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { parseDate, shortDate } from "../../utils/dates";

// One series per chart, so it needs no legend: the heading names it.
const SERIES = "var(--color-chart-series)";
const INK = "var(--color-chart-axis)";
const GRID = "var(--color-chart-grid)";

const format = (time) => shortDate(new Date(time));

// `data` is [{ date: "YYYY-MM-DD", value }]. A line is spaced by date; bars are one per logged day.
export default function ProgressChart({ title, unit, data, type, target }) {
  const points = data.map((d) => ({
    time: parseDate(d.date).getTime(),
    value: d.value,
  }));
  const Chart = type === "line" ? LineChart : BarChart;

  return (
    <figure aria-label={title}>
      <h3>
        {title} ({unit})
      </h3>
      {points.length === 0 ? (
        <p className="info-text">Nothing logged in this period.</p>
      ) : (
        <>
          {target && (
            <p className="info-text">
              Dashed line: target of {target} {unit}.
            </p>
          )}
          <ResponsiveContainer width="100%" height={220}>
            <Chart data={points} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis
                dataKey="time"
                tickFormatter={format}
                tick={{ fill: INK, fontSize: 12 }}
                minTickGap={16}
                {...(type === "line" && {
                  type: "number",
                  scale: "time",
                  domain: ["dataMin", "dataMax"],
                })}
              />
              <YAxis
                width={44}
                tick={{ fill: INK, fontSize: 12 }}
                // Weight moves within a narrow band; bars must start at zero.
                domain={
                  type === "line" ? ["dataMin - 1", "dataMax + 1"] : [0, (max) => Math.ceil(Math.max(max, target ?? 0))]
                }
                tickFormatter={(value) => Math.round(value * 10) / 10}
              />
              <Tooltip labelFormatter={format} formatter={(value) => [`${value} ${unit}`, title]} />
              {target && <ReferenceLine y={target} stroke={INK} strokeDasharray="4 4" />}
              {type === "line" ? (
                <Line dataKey="value" stroke={SERIES} strokeWidth={2} dot={{ r: 4 }} isAnimationActive={false} />
              ) : (
                <Bar dataKey="value" fill={SERIES} radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
              )}
            </Chart>
          </ResponsiveContainer>
          <details>
            <summary>Show as a table</summary>
            <div className="scroll">
              <table>
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>
                      {title} ({unit})
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((d) => (
                    <tr key={d.date}>
                      <td>{d.date}</td>
                      <td>{d.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </details>
        </>
      )}
    </figure>
  );
}
