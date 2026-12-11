'use client';

import { useEffect, useRef, useState } from 'react';
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const CHART_HEIGHT = 288;

/**
 * Tracks the rendered width of an element. Recharts' ResponsiveContainer did not
 * pass a size to the chart in the TherapeuticOS build, so the chart stayed empty.
 */
function useElementWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return { ref, width };
}

export function NeuralAgingTimeline({ coherenceData }: { coherenceData: number[] }) {
  const { ref, width } = useElementWidth<HTMLDivElement>();
  const data = coherenceData.map((score, index) => ({
    year: index + 1,
    coherence: Number((score * 100).toFixed(1)),
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm">Neural Aging Timeline (Swarm Coherence Forecast)</CardTitle>
      </CardHeader>
      <CardContent>
        <div ref={ref} className="w-full" style={{ height: CHART_HEIGHT }}>
          {width > 0 && (
          <LineChart width={width} height={CHART_HEIGHT} data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="year" stroke="hsl(var(--muted-foreground))" tickFormatter={(v) => `Yr ${v}`} />
            <YAxis
              stroke="hsl(var(--muted-foreground))"
              domain={[0, 100]}
              tickFormatter={(v) => `${v}%`}
            />
            <Tooltip
              contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))' }}
              formatter={(value: number) => [`${value}%`, 'Coherence']}
            />
            <Line
              type="monotone"
              dataKey="coherence"
              stroke="hsl(var(--primary))"
              strokeWidth={3}
              dot={{ r: 4 }}
              activeDot={{ r: 7 }}
              isAnimationActive={false}
            />
          </LineChart>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
