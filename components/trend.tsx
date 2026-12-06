"use client";
import {
  LineChart,
  Line,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
export function ScoreChart({
  points,
  color,
}: {
  points: { day: string; band: number }[];
  color: string;
}) {
  return (
    <div style={{ height: 150, marginTop: 16 }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points}>
          <CartesianGrid strokeDasharray="3 5" vertical={false} />
          <XAxis
            dataKey="day"
            tickFormatter={(d) => d.slice(5)}
            fontSize={10}
          />
          <YAxis domain={[0, 9]} width={24} fontSize={10} />
          <Tooltip />
          <Line
            dataKey="band"
            stroke={color}
            strokeWidth={2}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
