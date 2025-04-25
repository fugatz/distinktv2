import React from "react";

interface Stat {
  title: string;
  value: number;
  bgColor: string;
  textColor: string;
}

interface StatsCardProps {
  stats: Stat[];
}

export function StatsCard({ stats }: StatsCardProps) {
  return (
    <div className="bg-white shadow rounded-lg p-6 mb-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className={`p-4 ${stat.bgColor} rounded-lg`}>
            <h3 className="text-lg font-semibold text-gray-700">{stat.title}</h3>
            <p className={`mt-2 text-3xl font-bold ${stat.textColor}`}>{stat.value}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
