import type { ReactNode } from 'react';
import { Card } from '@/components/common/Card.js';
import { Loader } from '@/components/common/Loader.js';
import { cn } from '@/utils/helpers.js';

export interface ColumnDef<T> {
  header: string;
  key: string;
  className?: string;
  render?: (item: T) => ReactNode;
}

interface DataTableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  isLoading?: boolean;
  emptyMessage?: string;
}

export function DataTable<T extends { id: string | number }>({ columns, data, isLoading, emptyMessage = 'No records found.' }: DataTableProps<T>) {
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="border-b bg-muted/50">
          <tr>
            {columns.map(({ header, className }) => <th key={header} className={cn('h-11 px-4 text-left text-xs font-medium', className, 'text-muted-foreground')}>{header}</th>)}
          </tr>
        </thead>
        <tbody className="divide-y">
          {isLoading || data.length === 0 ? (
            <tr><td colSpan={columns.length} className="h-24 px-4 text-center text-muted-foreground">{isLoading ? <Loader className="py-4" /> : emptyMessage}</td></tr>
          ) : data.map((item) => (
            <tr key={item.id} className="transition-colors hover:bg-muted/50">
              {columns.map(({ header, key, className, render }) => <td key={header} className={cn('px-4 py-3', className)}>{render ? render(item) : (item as any)[key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
