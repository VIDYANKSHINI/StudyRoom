'use client'

import { useState } from 'react'
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { formatDuration } from '@/lib/utils'
import { BarChart3, TrendingUp, CheckCircle, Clock } from 'lucide-react'

interface AnalyticsMember {
  user_id: string
  full_name: string
  total_study_seconds: number
  total_tasks: number
  completed_tasks: number
}

interface DailyTrendItem {
  date: string
  [key: string]: string | number
}

interface AnalyticsViewProps {
  members: AnalyticsMember[]
  dailyTrends: DailyTrendItem[]
  totalStudySeconds: number
  totalTasks: number
  completedTasks: number
}

const COLORS = ['#7766D8', '#299D75', '#A99BFA', '#F59E0B']

export function AnalyticsView({
  members,
  dailyTrends,
  totalStudySeconds,
  totalTasks,
  completedTasks,
}: AnalyticsViewProps) {
  const [range, setRange] = useState<'7' | '30'>('7')

  const taskCompletionData = members.map((m) => ({
    name: m.full_name.split(' ')[0],
    completed: m.completed_tasks,
    pending: Math.max(0, m.total_tasks - m.completed_tasks),
    total: m.total_tasks,
    rate: m.total_tasks > 0 ? Math.round((m.completed_tasks / m.total_tasks) * 100) : 0,
  }))

  const memberStudyHoursData = members.map((m) => ({
    name: m.full_name.split(' ')[0],
    hours: Number((m.total_study_seconds / 3600).toFixed(1)),
  }))

  const overallCompletionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Study Analytics & Progress</h1>
        <p className="text-xs text-muted-foreground mt-0.5">
          Real database metrics for your group of friends in StudyRoom.
        </p>
      </div>

      {/* Top Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-[#7766D8]" /> Total Study Time
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono text-[#7766D8]">
              {formatDuration(totalStudySeconds)}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">Cumulative logged hours</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium flex items-center gap-1.5">
              <CheckCircle className="h-3.5 w-3.5 text-[#299D75]" /> Task Success Rate
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono text-[#299D75]">
              {overallCompletionRate}%
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">
              {completedTasks} of {totalTasks} finished
            </p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium flex items-center gap-1.5">
              <TrendingUp className="h-3.5 w-3.5 text-amber-500" /> Group Members
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono">
              {members.length}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">Active friends in group</p>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader className="pb-2">
            <CardDescription className="text-xs font-medium flex items-center gap-1.5">
              <BarChart3 className="h-3.5 w-3.5 text-blue-500" /> Daily Avg / Member
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-mono">
              {members.length > 0 ? (totalStudySeconds / 3600 / (members.length * 7)).toFixed(1) : 0}h
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-[11px] text-muted-foreground">Past 7 days average</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Study Hours Comparison */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-base font-bold">Study Hours Comparison</CardTitle>
            <CardDescription className="text-xs">
              Logged study hours per circle member
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            {memberStudyHoursData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
                No study sessions logged yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={memberStudyHoursData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="name" textAnchor="middle" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip
                    formatter={(val: any) => [`${val} hours`, 'Study Duration']}
                    contentStyle={{ borderRadius: 10, fontSize: 12 }}
                  />
                  <Bar dataKey="hours" fill="#7766D8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Task Completion by Member */}
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-base font-bold">Task Completion Stats</CardTitle>
            <CardDescription className="text-xs">
              Completed vs Pending academic goals
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[280px]">
            {taskCompletionData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-muted-foreground">
                No tasks created yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={taskCompletionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 12 }} />
                  <Tooltip contentStyle={{ borderRadius: 10, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="completed" name="Completed" fill="#299D75" stackId="a" radius={[0, 0, 0, 0]} />
                  <Bar dataKey="pending" name="Pending" fill="#A99BFA" stackId="a" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Member Breakdown Table */}
      <Card className="border-border">
        <CardHeader>
          <CardTitle className="text-base font-bold">Individual Member Performance</CardTitle>
          <CardDescription className="text-xs">
            Detailed breakdown of individual academic commitment
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2.5 font-semibold">Member</th>
                  <th className="py-2.5 font-semibold">Total Time</th>
                  <th className="py-2.5 font-semibold">Completed Tasks</th>
                  <th className="py-2.5 font-semibold">Total Tasks</th>
                  <th className="py-2.5 font-semibold">Completion Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {members.map((m) => {
                  const rate = m.total_tasks > 0 ? Math.round((m.completed_tasks / m.total_tasks) * 100) : 0
                  return (
                    <tr key={m.user_id}>
                      <td className="py-3 font-semibold text-foreground">{m.full_name}</td>
                      <td className="py-3 font-mono text-[#7766D8] font-bold">
                        {formatDuration(m.total_study_seconds)}
                      </td>
                      <td className="py-3 font-mono text-[#299D75] font-semibold">
                        {m.completed_tasks}
                      </td>
                      <td className="py-3 font-mono">{m.total_tasks}</td>
                      <td className="py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#299D75]/10 text-[#299D75]">
                          {rate}%
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

