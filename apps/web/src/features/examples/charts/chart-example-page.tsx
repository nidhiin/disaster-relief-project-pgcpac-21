import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@repo/ui/components/card';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@repo/ui/components/chart';
import { PageHeader } from '@/components/page-header';
import { useDocumentTitle } from '@/hooks/use-document-title';
import { categoryShare, monthlyMetrics } from '../sample-data';

const seriesConfig = {
  alpha: { label: 'Alpha', color: 'var(--chart-1)' },
  beta: { label: 'Beta', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const pieConfig = {
  value: { label: 'Share' },
  alpha: { label: 'Alpha', color: 'var(--chart-1)' },
  beta: { label: 'Beta', color: 'var(--chart-2)' },
  gamma: { label: 'Gamma', color: 'var(--chart-3)' },
} satisfies ChartConfig;

/** DEMO: Recharts through shadcn's themed `ChartContainer` (light/dark aware). */
export function ChartExamplePage() {
  useDocumentTitle('Charts example');
  return (
    <>
      <PageHeader
        title="Charts"
        description="Recharts with shadcn/ui chart theming. All data is fictional."
      />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly totals</CardTitle>
            <CardDescription>Bar chart · January to August</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={seriesConfig} className="aspect-auto h-72 w-full">
              <BarChart accessibilityLayer data={monthlyMetrics}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis tickLine={false} axisLine={false} width={32} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <ChartLegend content={<ChartLegendContent />} />
                <Bar dataKey="alpha" fill="var(--color-alpha)" radius={4} />
                <Bar dataKey="beta" fill="var(--color-beta)" radius={4} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Trend</CardTitle>
            <CardDescription>Stacked area chart</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={seriesConfig} className="aspect-auto h-72 w-full">
              <AreaChart accessibilityLayer data={monthlyMetrics} margin={{ left: 4, right: 4 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="month"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  interval="preserveStartEnd"
                  padding={{ left: 12, right: 12 }}
                />
                <ChartTooltip content={<ChartTooltipContent indicator="line" />} />
                <Area
                  dataKey="beta"
                  type="natural"
                  stackId="a"
                  fill="var(--color-beta)"
                  fillOpacity={0.4}
                  stroke="var(--color-beta)"
                />
                <Area
                  dataKey="alpha"
                  type="natural"
                  stackId="a"
                  fill="var(--color-alpha)"
                  fillOpacity={0.4}
                  stroke="var(--color-alpha)"
                />
              </AreaChart>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Category share</CardTitle>
            <CardDescription>Pie chart</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={pieConfig} className="mx-auto aspect-square max-h-72">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent nameKey="category" hideLabel />} />
                <Pie data={categoryShare} dataKey="value" nameKey="category" innerRadius={60}>
                  {categoryShare.map((entry) => (
                    <Cell key={entry.category} fill={`var(--color-${entry.category})`} />
                  ))}
                </Pie>
                <ChartLegend content={<ChartLegendContent nameKey="category" />} />
              </PieChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
