'use client';

import { useMemo } from 'react';
import { diffLines, Change } from 'diff';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';

interface DiffViewerProps {
  oldContent: string;
  newContent: string;
  oldLabel?: string;
  newLabel?: string;
}

export function DiffViewer({ 
  oldContent, 
  newContent, 
  oldLabel = 'Original',
  newLabel = 'Modified'
}: DiffViewerProps) {
  const changes = useMemo(() => {
    return diffLines(oldContent, newContent);
  }, [oldContent, newContent]);

  const stats = useMemo(() => {
    let additions = 0;
    let deletions = 0;
    changes.forEach((change) => {
      if (change.added) {
        additions += change.count || 0;
      } else if (change.removed) {
        deletions += change.count || 0;
      }
    });
    return { additions, deletions };
  }, [changes]);

  return (
    <Card className="border-primary/20">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Changes Preview</CardTitle>
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-green-500/20 border border-green-500" />
              <span className="text-green-500">+{stats.additions} additions</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded-full bg-red-500/20 border border-red-500" />
              <span className="text-red-500">-{stats.deletions} deletions</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="p-0">
        <ScrollArea className="h-[400px]">
          <div className="font-mono text-sm">
            {/* Header */}
            <div className="grid grid-cols-2 border-b border-primary/20 bg-muted/30">
              <div className="px-4 py-2 border-r border-primary/20">
                <span className="text-muted-foreground">{oldLabel}</span>
              </div>
              <div className="px-4 py-2">
                <span className="text-muted-foreground">{newLabel}</span>
              </div>
            </div>

            {/* Diff Content */}
            <div className="divide-y divide-primary/10">
              {changes.map((change, index) => {
                const lines = change.value.split('\n');
                // Remove last empty line from split
                if (lines[lines.length - 1] === '') {
                  lines.pop();
                }

                return lines.map((line, lineIndex) => {
                  const key = `${index}-${lineIndex}`;
                  
                  if (change.added) {
                    return (
                      <div
                        key={key}
                        className="grid grid-cols-2 bg-green-500/10 border-l-2 border-green-500"
                      >
                        <div className="px-4 py-1 border-r border-primary/20" />
                        <div className="px-4 py-1">
                          <span className="text-green-400">+ </span>
                          <span>{line || ' '}</span>
                        </div>
                      </div>
                    );
                  } else if (change.removed) {
                    return (
                      <div
                        key={key}
                        className="grid grid-cols-2 bg-red-500/10 border-l-2 border-red-500"
                      >
                        <div className="px-4 py-1 border-r border-primary/20">
                          <span className="text-red-400">- </span>
                          <span>{line || ' '}</span>
                        </div>
                        <div className="px-4 py-1" />
                      </div>
                    );
                  } else {
                    return (
                      <div key={key} className="grid grid-cols-2 hover:bg-muted/20">
                        <div className="px-4 py-1 border-r border-primary/20 text-muted-foreground">
                          <span className="opacity-0">  </span>
                          <span>{line || ' '}</span>
                        </div>
                        <div className="px-4 py-1 text-muted-foreground">
                          <span className="opacity-0">  </span>
                          <span>{line || ' '}</span>
                        </div>
                      </div>
                    );
                  }
                });
              })}
            </div>
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

