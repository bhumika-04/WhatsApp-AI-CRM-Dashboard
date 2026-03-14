import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';

interface KPICardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconColor: string;
  iconBgColor: string;
  subtitle?: ReactNode;
  trend?: {
    value: string;
    isPositive: boolean;
    icon: LucideIcon;
  };
}

export function KPICard({ title, value, icon: Icon, iconColor, iconBgColor, subtitle, trend }: KPICardProps) {
  return (
    <Card className="group border-2 border-gray-200 hover:border-blue-500 hover:shadow-xl transition-all duration-300 cursor-pointer">
      <CardContent className="p-4">
        <div className="flex flex-col items-center text-center gap-2">
          {/* Large Icon */}
          <div className={`h-12 w-12 rounded-xl ${iconBgColor} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}>
            <Icon className={`h-6 w-6 ${iconColor}`} />
          </div>

          {/* Title */}
          <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
            {title}
          </h3>

          {/* Value */}
          <div className="text-2xl font-bold text-gray-900">
            {value}
          </div>

          {/* Subtitle */}
          {subtitle && (
            <div className="flex items-center gap-2">
              {subtitle}
            </div>
          )}

          {/* Trend */}
          {trend && (
            <div className={`flex items-center text-xs font-medium ${trend.isPositive ? 'text-green-600' : 'text-red-600'}`}>
              <trend.icon className="h-3 w-3 mr-1" />
              <span>{trend.value}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
