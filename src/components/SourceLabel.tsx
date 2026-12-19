import React from 'react';
import type { DataOriginType } from '../types/workbench';

interface SourceLabelProps {
  source: DataOriginType;
  className?: string;
}

export const SourceLabel: React.FC<SourceLabelProps> = ({ source, className = '' }) => {
  if (source === '模拟数据') {
    return (
      <span className={`text-amber-400 font-medium ${className}`}>
        模拟数据（演示）
      </span>
    );
  }
  if (source === '真实公开数据') {
    return <span className={`text-teal-300 font-medium ${className}`}>真实公开数据</span>;
  }
  if (source === '问卷数据') {
    return <span className={`text-sky-300 font-medium ${className}`}>问卷数据</span>;
  }
  return <span className={`text-slate-300 font-medium ${className}`}>公开报告数据</span>;
};
